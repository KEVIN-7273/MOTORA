import mongoose, { Schema } from "mongoose";
import { OrderStatus } from "../libs/enums/order.enum";
import { Order } from "../libs/types/order";

const orderSchema = new Schema<Order>(
  {
    orderTotal: {
      type: Number,
      required: true,
      min: 0,
    },

    orderDelivery: {
      type: Number, // yetkazib berish narxi
      required: true,
      min: 0,
    },

    orderStatus: {
      type: String,
      enum: OrderStatus,
      default: OrderStatus.PAUSE,
    },

    memberId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Member",
    },
  },
  { timestamps: true, collection: "orders" }, // createdAt, updatedAt
);

// a'zoning buyurtmalarini status bo'yicha, yangisi birinchi qilib tez olish uchun
orderSchema.index({ memberId: 1, orderStatus: 1, createdAt: -1 });

export default mongoose.model<Order>("Order", orderSchema);
