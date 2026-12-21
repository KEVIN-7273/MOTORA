import mongoose, { Schema } from "mongoose";
import { OrderItem } from "../libs/types/order";

const orderItemSchema = new Schema<OrderItem>(
  {
    itemQuantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "itemQuantity must be an integer",
      },
    },

    itemPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    orderId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Order",
    },

    productId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Product",
    },
  },
  { timestamps: true, collection: "orderItems" },
);

orderItemSchema.index({ orderId: 1 });

export default mongoose.model<OrderItem>("OrderItem", orderItemSchema);
