import mongoose from "mongoose";

export const AUTH_TIMER = 24;

export const MORGAN_FORMAT = `:method :url :response-time [:status] \n`;

// URL'dan kelgan matn ko'rinishidagi id'ni MongoDB ObjectId'ga aylantiradi
export const shapeIntoMongooseObjectId = (target: any) => {
  return typeof target === "string"
    ? new mongoose.Types.ObjectId(target)
    : target;
};
