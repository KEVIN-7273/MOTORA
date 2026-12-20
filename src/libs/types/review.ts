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

export interface ReviewInput {
  productId: string;
  reviewRating: number;
  reviewContent?: string;
}

export interface ReviewInquiry {
  productId: string;
  page: number;
  limit: number;
}
