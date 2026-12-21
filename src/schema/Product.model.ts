import mongoose, { Schema } from "mongoose";
import { ProductCategory, ProductStatus } from "../libs/enums/product.enum";
import { Product } from "../libs/types/product";

const productSchema = new Schema<Product>(
  {
    productStatus: {
      type: String,
      enum: Object.values(ProductStatus),
      default: ProductStatus.PAUSE,
    },

    productCategory: {
      type: String,
      enum: Object.values(ProductCategory),
      required: true,
    },

    productName: {
      type: String,
      required: true,
    },

    productBrand: {
      type: String,
      required: true,
    },

    productPartNumber: {
      type: String,
      required: true,
    },

    productPrice: {
      type: Number,
      required: true,
    },

    productLeftCount: {
      type: Number,
      required: true,
    },

    productDesc: {
      type: String,
    },

    productImages: {
      type: [String],
      default: [],
    },

    productVehicles: {
      type: [Schema.Types.ObjectId],
      ref: "Vehicle",
      default: [],
    },

    productViews: {
      type: Number,
      default: 0,
    },

    productRating: {
      type: Number,
      default: 0,
    },

    productReviews: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

productSchema.index(
  { productPartNumber: 1, productBrand: 1 },
  { unique: true },
);
productSchema.index({ productVehicles: 1 });

export default mongoose.model<Product>("Product", productSchema);
