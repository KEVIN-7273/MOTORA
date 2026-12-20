import mongoose from "mongoose";
import { ProductCategory, ProductStatus } from "../enums/product.enum";

export interface Product {
  _id: mongoose.Types.ObjectId;
  productStatus: ProductStatus;
  productCategory: ProductCategory;
  productName: string;
  productBrand: string;
  productPartNumber: string;
  productPrice: number;
  productLeftCount: number;
  productDesc?: string;
  productImages: string[];
  productVehicles: mongoose.Types.ObjectId[];
  productViews: number;
  productRating: number;
  productReviews: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductInquiry {
  order: string;
  page: number;
  limit: number;
  productCategory?: ProductCategory;
  search?: string;
  vehicleId?: string;
}

export interface ProductInput {
  productStatus?: ProductStatus;
  productCategory: ProductCategory;
  productName: string;
  productBrand: string;
  productPartNumber: string;
  productPrice: number;
  productLeftCount: number;
  productDesc?: string;
  productImages: string[];
  productVehicles?: mongoose.Types.ObjectId[];
  productViews?: number;
  productRating?: number;
  productReviews?: number;
}

export interface ProductUpdateInput {
  _id?: mongoose.Types.ObjectId;
  productStatus?: ProductStatus;
  productCategory?: ProductCategory;
  productName?: string;
  productBrand?: string;
  productPartNumber?: string;
  productPrice?: number;
  productLeftCount?: number;
  productDesc?: string;
  productImages?: string[];
  productVehicles?: mongoose.Types.ObjectId[];
  productViews?: number;
  productRating?: number;
  productReviews?: number;
}
