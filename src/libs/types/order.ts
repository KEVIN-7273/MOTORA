import mongoose from "mongoose";
import { OrderStatus } from "../enums/order.enum";
import { Product } from "./product";

export interface OrderItem {
  _id: mongoose.Types.ObjectId;
  itemQuantity: number;
  itemPrice: number;
  orderId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  _id: mongoose.Types.ObjectId;
  orderTotal: number;
  orderDelivery: number;
  orderStatus: OrderStatus;
  memberId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  /** aggregation orqali qo'shiladi */
  orderItems?: OrderItem[];
  productData?: Partial<Product>[];
}

export interface OrderInquiry {
  page: number;
  limit: number;
  orderStatus: OrderStatus;
}

export interface OrderItemInput {
  itemQuantity: number;
  itemPrice: number;
  productId: mongoose.Types.ObjectId;
  orderId?: mongoose.Types.ObjectId;
}

export interface OrderUpdateInput {
  orderId: string;
  orderStatus: OrderStatus;
}
