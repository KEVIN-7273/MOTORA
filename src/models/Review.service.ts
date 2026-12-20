import mongoose from "mongoose";
import { Member } from "../libs/types/member";
import { Review, ReviewInput, ReviewInquiry } from "../libs/types/review";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { OrderStatus } from "../libs/enums/order.enum";
import { ProductStatus } from "../libs/enums/product.enum";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import ReviewModel from "../schema/Review.model";
import ProductModel from "../schema/Product.model";
import OrderModel from "../schema/Order.model";
import OrderItemModel from "../schema/OrderItem.model";
import MemberService from "./Member.service";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

class ReviewService {
  private readonly reviewModel;
  private readonly memberService;

  constructor() {
    this.reviewModel = ReviewModel;
    this.memberService = new MemberService();
  }

  public async createReview(
    member: Member,
    input: ReviewInput,
  ): Promise<Review> {
    const { productId, reviewRating, reviewContent } = input ?? {};
    if (
      typeof productId !== "string" ||
      !OBJECT_ID_PATTERN.test(productId) ||
      !Number.isInteger(reviewRating) ||
      reviewRating < 1 ||
      reviewRating > 5 ||
      (reviewContent !== undefined &&
        (typeof reviewContent !== "string" || reviewContent.length > 1000))
    )
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_REVIEW);

    const memberId = shapeIntoMongooseObjectId(member._id);
    const productObjectId = shapeIntoMongooseObjectId(productId);
    await this.memberService.checkActiveMember(memberId);

    // DB: product mavjud va o'chirilmaganligi tekshiriladi
    const product = await ProductModel.exists({
      _id: productObjectId,
      productStatus: { $ne: ProductStatus.DELETE },
    });
    if (!product) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    await this.checkPurchased(memberId, productObjectId);

    let review;
    try {
      // DB: reviews kolleksiyasiga sharh yoziladi (a'zo + product unique)
      review = await this.reviewModel.create({
        reviewRating: reviewRating,
        reviewContent: reviewContent,
        memberId: memberId,
        productId: productObjectId,
      });
    } catch (err: any) {
      if (err?.code === 11000)
        throw new Errors(HttpCode.BAD_REQUEST, Message.REVIEW_EXISTS);
      console.log("Error, model:createReview:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }

    // DB: productning o'rtacha bahosi va sharhlar soni bitta atomik so'rovda yangilanadi
    await ProductModel.updateOne({ _id: productObjectId }, [
      {
        $set: {
          productRating: {
            $divide: [
              {
                $add: [
                  { $multiply: ["$productRating", "$productReviews"] },
                  reviewRating,
                ],
              },
              { $add: ["$productReviews", 1] },
            ],
          },
          productReviews: { $add: ["$productReviews", 1] },
        },
      },
    ]).exec();

    return review.toJSON() as Review;
  }

  public async getReviews(inquiry: ReviewInquiry): Promise<Review[]> {
    // DB: productning sharhlari muallifning nick va rasmi bilan, yangisi birinchi olinadi
    const result = await this.reviewModel
      .aggregate([
        { $match: { productId: shapeIntoMongooseObjectId(inquiry.productId) } },
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: (inquiry.page - 1) * inquiry.limit },
        { $limit: inquiry.limit },
        {
          $lookup: {
            from: "members",
            let: { memberId: "$memberId" },
            pipeline: [
              { $match: { $expr: { $eq: ["$_id", "$$memberId"] } } },
              { $project: { _id: 0, memberNick: 1, memberImage: 1 } }, // telefon va boshqalar chiqmaydi
            ],
            as: "memberData",
          },
        },
        { $unwind: { path: "$memberData", preserveNullAndEmptyArrays: true } },
      ])
      .exec();

    return result;
  }

  // sharh faqat productni qabul qilgan (FINISH buyurtma) a'zodan
  private async checkPurchased(
    memberId: mongoose.Types.ObjectId,
    productId: mongoose.Types.ObjectId,
  ): Promise<void> {
    // DB: a'zoning yakunlangan (FINISH) buyurtmalari olinadi
    const orders = await OrderModel.find(
      { memberId: memberId, orderStatus: OrderStatus.FINISH },
      { _id: 1 },
    )
      .lean()
      .exec();

    // DB: shu buyurtmalardan birida bu product borligi tekshiriladi
    const purchased =
      orders.length > 0 &&
      (await OrderItemModel.exists({
        orderId: { $in: orders.map((order) => order._id) },
        productId: productId,
      }));
    if (!purchased) throw new Errors(HttpCode.FORBIDDEN, Message.NOT_PURCHASED);
  }
}

export default ReviewService;
