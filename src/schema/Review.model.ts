import mongoose, { Schema } from "mongoose";
import { Review } from "../libs/types/review";

const reviewSchema = new Schema<Review>(
  {
    reviewRating: {
      type: Number, // 1 dan 5 gacha yulduz
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "reviewRating must be an integer",
      },
    },

    reviewContent: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    memberId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Member",
    },

    productId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Product",
    },
  },
  { timestamps: true }, // createdAt, updatedAt
);

// bitta a'zo bitta productga faqat bitta sharh yozadi
reviewSchema.index({ memberId: 1, productId: 1 }, { unique: true });
// product sahifasida sharhlarni yangisidan boshlab tez olish uchun
reviewSchema.index({ productId: 1, createdAt: -1 });

export default mongoose.model<Review>("Review", reviewSchema);
