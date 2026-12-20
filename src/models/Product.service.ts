import Errors, { HttpCode, Message } from "../libs/Errors";
import {
  Product,
  ProductInput,
  ProductInquiry,
  ProductUpdateInput,
} from "../libs/types/product";
import { ProductStatus } from "../libs/enums/product.enum";
import { T } from "../libs/types/common";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import ProductModel from "../schema/Product.model";
import VehicleModel from "../schema/Vehicle.model";
import mongoose from "mongoose";
import ViewService from "./View.service";
import { ViewGroup } from "../libs/enums/view.enum";
import { ViewInput } from "../libs/types/view";

class ProductService {
  private readonly productModel;
  private readonly viewService;

  constructor() {
    this.productModel = ProductModel;
    this.viewService = new ViewService();
  }

  // Tanlangan mashina id'larini massivga keltiradi va bazada borligini tekshiradi
  private async verifyVehicles(value: unknown) {
    const list = value === undefined || value === "" ? [] : [value].flat();
    const ids = [...new Set(list.map(String))].map((id) =>
      shapeIntoMongooseObjectId(id),
    );
    // DB: tanlangan id'larning hammasi vehicles kolleksiyasida borligi sanab tekshiriladi
    const found = await VehicleModel.countDocuments({
      _id: { $in: ids },
    }).exec();
    if (found !== ids.length) throw new Error("Unknown vehicle id");
    return ids;
  }

  /** SPA */

  public async getProducts(inquiry: ProductInquiry): Promise<Product[]> {
    const match: T = { productStatus: ProductStatus.PROCESS };
    const conditions: T[] = [];

    if (inquiry.productCategory)
      match.productCategory = inquiry.productCategory;

    if (inquiry.search) {
      // maxsus belgilar ekranlanadi - "(" kabi belgilar regex xatosi bermaydi
      const escaped = inquiry.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      conditions.push({
        $or: [
          { productName: regex },
          { productBrand: regex },
          { productPartNumber: regex },
        ],
      });
    }

    if (inquiry.vehicleId) {
      // tanlangan mashinaga mos productlar + universal (mashina ro'yxati bo'sh) productlar
      conditions.push({
        $or: [
          { productVehicles: shapeIntoMongooseObjectId(inquiry.vehicleId) },
          { productVehicles: { $size: 0 } },
        ],
      });
    }
    if (conditions.length) match.$and = conditions;

    const sort: T =
      inquiry.order === "productPrice"
        ? { productPrice: 1, _id: 1 }
        : { [inquiry.order]: -1, _id: -1 };

    // DB: sotuvdagi (PROCESS) productlar filtrlanadi, saralanadi va sahifalab olinadi
    const result = await this.productModel
      .aggregate([
        { $match: match },
        { $sort: sort },
        { $skip: (inquiry.page - 1) * inquiry.limit },
        { $limit: inquiry.limit },
      ])
      .exec();

    return result;
  }

  public async getProduct(
    memberId: mongoose.Types.ObjectId | null,
    id: string,
  ): Promise<Product> {
    // noto'g'ri id 500 emas, "topilmadi" (404) bo'ladi
    if (!mongoose.isValidObjectId(id))
      throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
    const productId = shapeIntoMongooseObjectId(id);

    // DB: sotuvdagi (PROCESS) product mos mashinalari bilan birga olinadi
    const result = await this.productModel
      .findOne({ _id: productId, productStatus: ProductStatus.PROCESS })
      .populate("productVehicles", "vehicleBrand vehicleModel vehicleYear")
      .lean()
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    if (memberId) {
      const input: ViewInput = {
        viewGroup: ViewGroup.PRODUCT,
        memberId: shapeIntoMongooseObjectId(memberId), // token'dan matn bo'lib keladi
        viewRefId: productId,
      };
      const isFirstView = await this.viewService.insertMemberView(input);

      if (isFirstView) {
        // DB: a'zo productni birinchi marta ko'rdi - productViews 1 ga oshiriladi
        await this.productModel
          .updateOne({ _id: productId }, { $inc: { productViews: 1 } })
          .exec();
        result.productViews += 1; // javob ham yangilanadi (populate saqlanadi)
      }
    }

    return result as Product;
  }

  /** SSR */

  public async getAllProducts(): Promise<Product[]> {
    // DB: barcha mahsulotlar olinadi, eng yangisi birinchi (lean - oddiy JS obyekt qaytadi)
    // populate: productVehicles id'lari o'rniga mashinaning brand/model/yili ham olinadi
    const result = await this.productModel
      .find()
      .sort({ createdAt: -1 })
      .populate("productVehicles", "vehicleBrand vehicleModel vehicleYear")
      .lean()
      .exec();
    return result as Product[];
  }

  public async createNewProduct(input: ProductInput): Promise<Product> {
    try {
      input.productVehicles = await this.verifyVehicles(input.productVehicles);
      // DB: products kolleksiyasiga yangi mahsulot yoziladi (schema qoidalari tekshiriladi)
      const result = await this.productModel.create(input);
      return result.toJSON() as Product;
    } catch (err) {
      console.error("Error, model:createNewProduct:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }

  public async updateChosenProduct(
    id: string,
    input: ProductUpdateInput,
  ): Promise<Product> {
    let result;
    try {
      if (input.productVehicles !== undefined) {
        input.productVehicles = await this.verifyVehicles(
          input.productVehicles,
        );
      }
      // DB: id bo'yicha mahsulot topilib, faqat yuborilgan maydonlari yangilanadi
      // new: true - yangilangan hujjat qaytadi, runValidators - enum/type qoidalari tekshiriladi
      result = await this.productModel
        .findOneAndUpdate({ _id: shapeIntoMongooseObjectId(id) }, input, {
          new: true,
          runValidators: true,
        })
        .exec();
    } catch (err) {
      console.error("Error, model:updateChosenProduct:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);
    }
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.UPDATE_FAILED);
    return result.toJSON() as Product;
  }
}

export default ProductService;
