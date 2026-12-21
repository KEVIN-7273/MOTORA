import mongoose from "mongoose";

export const AUTH_TIMER = 24;

export const DELIVERY_FEE = 5;
export const FREE_DELIVERY_FROM = 100;

export const CLIENT_URLS = ["http://localhost:3002"];

export const MORGAN_FORMAT = `:method :url :response-time [:status] \n`;

export const shapeIntoMongooseObjectId = (target: any) => {
  return typeof target === "string"
    ? new mongoose.Types.ObjectId(target)
    : target;
};
