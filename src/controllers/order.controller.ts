import { Response } from "express";
import { T } from "../libs/types/common";
import { ExtendedRequest } from "../libs/types/member";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { OrderInquiry, OrderUpdateInput } from "../libs/types/order";
import { OrderStatus } from "../libs/enums/order.enum";
import OrderService from "../models/Order.service";

const orderService = new OrderService();

const orderController: T = {};

orderController.createOrder = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("createOrder");
    const result = await orderService.createOrder(req.member, req.body);

    res.status(HttpCode.CREATED).json(result);
  } catch (err) {
    console.log("Error, createOrder:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

// a'zo ko'radigan statuslar (DELETE - bekor qilingan, ro'yxatda chiqmaydi)
const MY_ORDER_STATUSES = [
  OrderStatus.PAUSE,
  OrderStatus.PROCESS,
  OrderStatus.FINISH,
];

orderController.getMyOrders = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("getMyOrders");
    const { page, limit, orderStatus } = req.query;
    if (!MY_ORDER_STATUSES.includes(orderStatus as OrderStatus))
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_QUERY);

    // noto'g'ri yoki berilmagan qiymatlar o'rniga standart qiymat olinadi
    const pageNum = Math.floor(Number(page));
    const limitNum = Math.floor(Number(limit));
    const inquiry: OrderInquiry = {
      page:
        Number.isSafeInteger(pageNum) && pageNum >= 1
          ? Math.min(pageNum, 10000)
          : 1,
      limit:
        Number.isSafeInteger(limitNum) && limitNum >= 1
          ? Math.min(limitNum, 50)
          : 10,
      orderStatus: orderStatus as OrderStatus,
    };

    const result = await orderService.getMyOrders(req.member, inquiry);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getMyOrders:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

orderController.updateOrder = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("updateOrder");
    const input: OrderUpdateInput = req.body;
    const result = await orderService.updateOrder(req.member, input);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, updateOrder:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

export default orderController;
