import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import ProductService from "../models/Product.service";
import VehicleService from "../models/Vehicle.service";
import { AdminRequest } from "../libs/types/member";
import { ProductInput } from "../libs/types/product";
import { toUrlPath } from "../libs/utils/uploader";

const productService = new ProductService();
const vehicleService = new VehicleService();

const productController: T = {};

/** SPA */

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
