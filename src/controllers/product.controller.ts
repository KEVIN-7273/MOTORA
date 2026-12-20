import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import ProductService from "../models/Product.service";
import VehicleService from "../models/Vehicle.service";
import { AdminRequest, ExtendedRequest } from "../libs/types/member";
import { ProductInput, ProductInquiry } from "../libs/types/product";
import { ProductCategory } from "../libs/enums/product.enum";
import mongoose from "mongoose";
import { toUrlPath } from "../libs/utils/uploader";

const productService = new ProductService();
const vehicleService = new VehicleService();

const productController: T = {};

/** SPA */

const PRODUCT_ORDERS = [
  "createdAt",
  "productPrice",
  "productViews",
  "productRating",
];

productController.getProducts = async (req: Request, res: Response) => {
  try {
    console.log("getProducts");
    const { page, limit, order, productCategory, search, vehicleId } =
      req.query;

    // noto'g'ri yoki berilmagan qiymatlar o'rniga standart qiymat olinadi
    const pageNum = Math.floor(Number(page));
    const limitNum = Math.floor(Number(limit));
    const inquiry: ProductInquiry = {
      order: PRODUCT_ORDERS.includes(String(order))
        ? String(order)
        : "createdAt",
      page:
        Number.isSafeInteger(pageNum) && pageNum >= 1
          ? Math.min(pageNum, 10000)
          : 1,
      limit:
        Number.isSafeInteger(limitNum) && limitNum >= 1
          ? Math.min(limitNum, 50)
          : 8,
    };

    if (productCategory) {
      if (
        !Object.values(ProductCategory).includes(
          productCategory as ProductCategory,
        )
      )
        throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_QUERY);
      inquiry.productCategory = productCategory as ProductCategory;
    }
    if (vehicleId) {
      if (!mongoose.isValidObjectId(vehicleId))
        throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_QUERY);
      inquiry.vehicleId = String(vehicleId);
    }
    if (search && String(search).trim()) inquiry.search = String(search).trim();

    const result = await productService.getProducts(inquiry);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getProducts:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

productController.getProduct = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("getProduct");
    const id = String(req.params.id);
    const memberId = req.member?._id ?? null; // retrieveAuth: login qilmagan bo'lsa null

    const result = await productService.getProduct(memberId, id);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getProduct:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

/** SSR */

productController.getAllProducts = async (req: Request, res: Response) => {
  try {
    console.log("getAllProducts");
    const data = await productService.getAllProducts();
    const vehicles = await vehicleService.getAllVehicles(); // forma uchun mashinalar ro'yxati
    res.render("products", { products: data, vehicles: vehicles });
  } catch (err) {
    console.log("Error, getAllProducts:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

productController.createNewProduct = async (
  req: AdminRequest,
  res: Response,
) => {
  try {
    console.log("createNewProduct");
    if (!req.files?.length)
      throw new Errors(HttpCode.BAD_REQUEST, Message.NO_IMAGE);

    const data: ProductInput = req.body;
    data.productImages = req.files.map((ele) => toUrlPath(ele.path));

    await productService.createNewProduct(data);

    res.send(
      `<script>alert("Successful creation"); window.location.replace("/admin/product/all");</script>`,
    );
  } catch (err) {
    console.log("Error, createNewProduct:", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
    const text = JSON.stringify(message).replace(/</g, "\\u003c");
    res.send(
      `<script>alert(${text}); window.location.replace("/admin/product/all");</script>`,
    );
  }
};

productController.updateChosenProduct = async (
  req: AdminRequest,
  res: Response,
) => {
  try {
    console.log("updateChosenProduct");
    const id = req.params.id;
    const result = await productService.updateChosenProduct(id, req.body);
    res.status(HttpCode.OK).json({ data: result });
  } catch (err) {
    console.log("Error, updateChosenProduct:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

export default productController;
