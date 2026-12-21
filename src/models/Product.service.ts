import Errors, { HttpCode, Message } from "../libs/Errors";
import {
  Product,
  ProductInput,
  ProductInquiry,
  ProductUpdateInput,
} from "../libs/types/product";
import { ProductStatus } from "../libs/enums/product.enum";
import { T } from "../libs/types/common";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import ProductModel from "../schema/Product.model";
import VehicleModel from "../schema/Vehicle.model";
import mongoose from "mongoose";
import ViewService from "./View.service";
import { ViewGroup } from "../libs/enums/view.enum";
import { ViewInput } from "../libs/types/view";

class ProductService {
  private readonly productModel;
  private readonly viewService;

  constructor() {
    this.productModel = ProductModel;
    this.viewService = new ViewService();
  }

  private async verifyVehicles(value: unknown) {
    const list = value === undefined || value === "" ? [] : [value].flat();
    const ids = [...new Set(list.map(String))].map((id) =>
      shapeIntoMongooseObjectId(id),
    );
    const found = await VehicleModel.countDocuments({
      _id: { $in: ids },
    }).exec();
    if (found !== ids.length) throw new Error("Unknown vehicle id");
    return ids;
  }

  public async getProducts(inquiry: ProductInquiry): Promise<Product[]> {
    const match: T = { productStatus: ProductStatus.PROCESS };
    const conditions: T[] = [];

    if (inquiry.productCategory)
      match.productCategory = inquiry.productCategory;

    if (inquiry.search) {
      const escaped = inquiry.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      conditions.push({
        $or: [
          { productName: regex },
          { productBrand: regex },
          { productPartNumber: regex },
        ],
      });
    }

    if (inquiry.vehicleId) {
      conditions.push({
        $or: [
          { productVehicles: shapeIntoMongooseObjectId(inquiry.vehicleId) },
          { productVehicles: { $size: 0 } },
        ],
      });
    }
    if (conditions.length) match.$and = conditions;

    const sort: T =
      inquiry.order === "productPrice"
        ? { productPrice: 1, _id: 1 }
        : { [inquiry.order]: -1, _id: -1 };

    const result = await this.productModel
      .aggregate([
        { $match: match },
        { $sort: sort },
        { $skip: (inquiry.page - 1) * inquiry.limit },
        { $limit: inquiry.limit },
      ])
      .exec();

    return result;
  }

  public async getProduct(
    memberId: mongoose.Types.ObjectId | null,
    id: string,
  ): Promise<Product> {
    if (!mongoose.isValidObjectId(id))
      throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
    const productId = shapeIntoMongooseObjectId(id);

    const result = await this.productModel
      .findOne({ _id: productId, productStatus: ProductStatus.PROCESS })
      .populate("productVehicles", "vehicleBrand vehicleModel vehicleYear")
      .lean()
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    if (memberId) {
      const input: ViewInput = {
        viewGroup: ViewGroup.PRODUCT,
        memberId: shapeIntoMongooseObjectId(memberId),
        viewRefId: productId,
      };
      const isFirstView = await this.viewService.insertMemberView(input);

      if (isFirstView) {
        await this.productModel
          .updateOne({ _id: productId }, { $inc: { productViews: 1 } })
          .exec();
        result.productViews += 1;
      }
    }

    return result as Product;
  }

  public async getAllProducts(): Promise<Product[]> {
    const result = await this.productModel
      .find()
      .sort({ createdAt: -1 })
      .populate("productVehicles", "vehicleBrand vehicleModel vehicleYear")
      .lean()
      .exec();
    return result as Product[];
  }

  public async createNewProduct(input: ProductInput): Promise<Product> {
    try {
      input.productVehicles = await this.verifyVehicles(input.productVehicles);
      const result = await this.productModel.create(input);
      return result.toJSON() as Product;
    } catch (err) {
      console.error("Error, model:createNewProduct:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }

  public async updateChosenProduct(
    id: string,
    input: ProductUpdateInput,
  ): Promise<Product> {
    let result;
    try {
      if (input.productVehicles !== undefined) {
        input.productVehicles = await this.verifyVehicles(
          input.productVehicles,
        );
      }
      result = await this.productModel
        .findOneAndUpdate({ _id: shapeIntoMongooseObjectId(id) }, input, {
          new: true,
          runValidators: true,
        })
        .exec();
    } catch (err) {
      console.error("Error, model:updateChosenProduct:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);
    }
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.UPDATE_FAILED);
    return result.toJSON() as Product;
  }
}

export default ProductService;
