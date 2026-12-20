import mongoose from "mongoose";

export interface Review {
  _id: mongoose.Types.ObjectId;
  reviewRating: number;
  reviewContent?: string;
  memberId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
