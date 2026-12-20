import mongoose from "mongoose";

export const AUTH_TIMER = 24;

// yetkazib berish: buyurtma FREE_DELIVERY_FROM dan kam bo'lsa DELIVERY_FEE olinadi
export const DELIVERY_FEE = 5;
export const FREE_DELIVERY_FROM = 100;

export const MORGAN_FORMAT = `:method :url :response-time [:status] \n`;

// URL'dan kelgan matn ko'rinishidagi id'ni MongoDB ObjectId'ga aylantiradi
export const shapeIntoMongooseObjectId = (target: any) => {
  return typeof target === "string"
    ? new mongoose.Types.ObjectId(target)
    : target;
};
