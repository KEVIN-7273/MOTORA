import mongoose from "mongoose";
import { Member } from "../libs/types/member";
import {
  Order,
  OrderInquiry,
  OrderItemInput,
  OrderUpdateInput,
} from "../libs/types/order";
import { T } from "../libs/types/common";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { MemberStatus } from "../libs/enums/member.enum";
import { ProductStatus } from "../libs/enums/product.enum";
import { OrderStatus } from "../libs/enums/order.enum";
import {
  DELIVERY_FEE,
  FREE_DELIVERY_FROM,
  shapeIntoMongooseObjectId,
} from "../libs/utils/config";
import OrderModel from "../schema/Order.model";
import OrderItemModel from "../schema/OrderItem.model";
import ProductModel from "../schema/Product.model";
import MemberModel from "../schema/Member.model";
import MemberService from "./Member.service";

const MAX_ORDER_LINES = 50;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/; // faqat 24 belgili hex matn (son yoki obyekt emas)

// a'zo qila oladigan status o'zgarishlari: yangi status -> qaysi statusdan o'tish mumkin
const ALLOWED_TRANSITIONS = new Map<unknown, OrderStatus>([
  [OrderStatus.DELETE, OrderStatus.PAUSE], // bekor qilish
  [OrderStatus.PROCESS, OrderStatus.PAUSE], // to'lash
  [OrderStatus.FINISH, OrderStatus.PROCESS], // qabul qilganini tasdiqlash
]);

// pul summalarini 2 xonagacha yaxlitlash (0.1 + 0.2 muammosi)
const roundMoney = (value: number) => Math.round(value * 100) / 100;

class OrderService {
  private readonly orderModel;
  private readonly orderItemModel;
  private readonly memberService;

  constructor() {
    this.orderModel = OrderModel;
    this.orderItemModel = OrderItemModel;
    this.memberService = new MemberService();
  }

  public async createOrder(member: Member, input: unknown): Promise<Order> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    const quantities = this.parseOrderInput(input);

    await this.ensureActiveMember(memberId);

    // DB: savatdagi productlar bazadan olinadi - narx va ombor faqat shu yerdan
    const productIds = [...quantities.keys()].map((id) =>
      shapeIntoMongooseObjectId(id),
    );
    const products = await ProductModel.find(
      { _id: { $in: productIds }, productStatus: ProductStatus.PROCESS },
      { productPrice: 1, productLeftCount: 1 },
    )
      .lean()
      .exec();
    if (products.length !== productIds.length)
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_ORDER);

    const items: OrderItemInput[] = products.map((product) => {
      const quantity = quantities.get(String(product._id)) as number;
      if (quantity > product.productLeftCount)
        throw new Errors(HttpCode.BAD_REQUEST, Message.NOT_ENOUGH_STOCK);
      return {
        itemQuantity: quantity,
        itemPrice: product.productPrice, // mijoz yuborgan narx emas, bazadagi narx
        productId: product._id,
      };
    });

    const amount = roundMoney(
      items.reduce((sum, item) => sum + item.itemPrice * item.itemQuantity, 0),
    );
    const delivery = amount < FREE_DELIVERY_FROM ? DELIVERY_FEE : 0;

    let newOrder;
    try {
      // DB: orders kolleksiyasiga yangi buyurtma yoziladi (status: PAUSE)
      newOrder = await this.orderModel.create({
        orderTotal: roundMoney(amount + delivery),
        orderDelivery: delivery,
        memberId: memberId,
      });
    } catch (err) {
      console.log("Error, model:createOrder:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }

    await this.recordOrderItems(newOrder._id, items);

    return newOrder.toJSON() as Order;
  }

  public async getMyOrders(
    member: Member,
    inquiry: OrderInquiry,
  ): Promise<Order[]> {
    const memberId = shapeIntoMongooseObjectId(member._id);

    // DB: a'zoning tanlangan statusdagi buyurtmalari itemlari va product ma'lumoti bilan olinadi
    const result = await this.orderModel
      .aggregate([
        { $match: { memberId: memberId, orderStatus: inquiry.orderStatus } },
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: (inquiry.page - 1) * inquiry.limit },
        { $limit: inquiry.limit },
        {
          $lookup: {
            from: "orderItems",
            localField: "_id",
            foreignField: "orderId",
            as: "orderItems",
          },
        },
        {
          $lookup: {
            from: "products",
            let: { productIds: "$orderItems.productId" },
            pipeline: [
              { $match: { $expr: { $in: ["$_id", "$$productIds"] } } },
              // sahifaga kerakli maydonlargina (ombor, views, mashinalar emas)
              {
                $project: {
                  productName: 1,
                  productBrand: 1,
                  productPartNumber: 1,
                  productImages: 1,
                  productPrice: 1,
                },
              },
            ],
            as: "productData",
          },
        },
      ])
      .exec();

    return result;
  }

  public async updateOrder(
    member: Member,
    input: OrderUpdateInput,
  ): Promise<Order> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    const orderId = typeof input?.orderId === "string" ? input.orderId : "";
    if (!OBJECT_ID_PATTERN.test(orderId))
      throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const newStatus = input.orderStatus;
    const fromStatus = ALLOWED_TRANSITIONS.get(newStatus);
    if (!fromStatus)
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

    await this.ensureActiveMember(memberId);

    // DB: status faqat to'g'ri eski statusdan o'zgaradi (atomik) - ikki marta "to'lash" o'tmaydi
    const result = await this.orderModel
      .findOneAndUpdate(
        {
          _id: shapeIntoMongooseObjectId(orderId),
          memberId: memberId,
          orderStatus: fromStatus,
        },
        { orderStatus: newStatus },
        { new: true },
      )
      .lean()
      .exec();
    if (!result) throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

    if (newStatus === OrderStatus.PROCESS) {
      await this.takeFromStock(result._id);
      await this.memberService.addUserPoint(member, 1);
    }

    return result as Order;
  }

  // to'langan buyurtma itemlari ombordan ayiriladi; yetmasa hammasi orqaga qaytariladi
  private async takeFromStock(orderId: mongoose.Types.ObjectId): Promise<void> {
    // DB: buyurtmaning itemlari olinadi
    const items = await this.orderItemModel.find({ orderId: orderId }).lean();
    const taken: { productId: mongoose.Types.ObjectId; quantity: number }[] =
      [];

    for (const item of items) {
      // DB: omborda yetarli bo'lsagina productLeftCount kamaytiriladi (shartli, atomik)
      const update = await ProductModel.updateOne(
        { _id: item.productId, productLeftCount: { $gte: item.itemQuantity } },
        { $inc: { productLeftCount: -item.itemQuantity } },
      ).exec();

      if (update.modifiedCount !== 1) {
        for (const done of taken) {
          // DB: oldin ayirilgan miqdorlar omborga qaytariladi
          await ProductModel.updateOne(
            { _id: done.productId },
            { $inc: { productLeftCount: done.quantity } },
          ).exec();
        }
        // DB: buyurtma yana PAUSE holatiga qaytariladi
        await this.orderModel
          .updateOne(
            { _id: orderId, orderStatus: OrderStatus.PROCESS },
            { orderStatus: OrderStatus.PAUSE },
          )
          .exec();
        throw new Errors(HttpCode.BAD_REQUEST, Message.NOT_ENOUGH_STOCK);
      }
      taken.push({ productId: item.productId, quantity: item.itemQuantity });
    }
  }

  private async ensureActiveMember(
    memberId: mongoose.Types.ObjectId,
  ): Promise<void> {
    // DB: a'zo hali ham ACTIVE ekani tekshiriladi (token amal qilib turganda BLOCK bo'lgan bo'lishi mumkin)
    const isActive = await MemberModel.exists({
      _id: memberId,
      memberStatus: MemberStatus.ACTIVE,
    });
    if (!isActive) throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
  }

  // body'ni tekshiradi va bir xil productlarni birlashtiradi: productId -> umumiy soni
  private parseOrderInput(input: unknown): Map<string, number> {
    if (
      !Array.isArray(input) ||
      input.length === 0 ||
      input.length > MAX_ORDER_LINES
    )
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_ORDER);

    const quantities = new Map<string, number>();
    for (const item of input as T[]) {
      const productId =
        typeof item?.productId === "string" ? item.productId.toLowerCase() : "";
      const quantity = item?.itemQuantity; // faqat son (true, "2" kabi qiymatlar emas)
      if (
        !OBJECT_ID_PATTERN.test(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      )
        throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_ORDER);
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    }
    return quantities;
  }

  private async recordOrderItems(
    orderId: mongoose.Types.ObjectId,
    items: OrderItemInput[],
  ): Promise<void> {
    try {
      // DB: buyurtma itemlari orderItems kolleksiyasiga bitta so'rovda yoziladi
      await this.orderItemModel.insertMany(
        items.map((item) => ({ ...item, orderId: orderId })),
      );
    } catch (err) {
      console.log("Error, model:recordOrderItems:", err);
      // DB: itemlar yozilmadi - yarim buyurtma qolmasligi uchun order (va yozilgan itemlar) o'chiriladi
      await this.orderItemModel.deleteMany({ orderId: orderId }).exec();
      await this.orderModel.deleteOne({ _id: orderId }).exec();
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }
}

export default OrderService;
