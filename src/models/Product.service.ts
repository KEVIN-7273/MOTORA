import Errors, { HttpCode, Message } from "../libs/Errors";
import {
  Product,
  ProductInput,
  ProductUpdateInput,
} from "../libs/types/product";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import ProductModel from "../schema/Product.model";
import VehicleModel from "../schema/Vehicle.model";

class ProductService {
  private readonly productModel;

  constructor() {
    this.productModel = ProductModel;
  }

  // Tanlangan mashina id'larini massivga keltiradi va bazada borligini tekshiradi
  private async verifyVehicles(value: unknown) {
    const list = value === undefined || value === "" ? [] : [value].flat();
    const ids = [...new Set(list.map(String))].map((id) =>
      shapeIntoMongooseObjectId(id),
    );
    // DB: tanlangan id'larning hammasi vehicles kolleksiyasida borligi sanab tekshiriladi
    const found = await VehicleModel.countDocuments({
      _id: { $in: ids },
    }).exec();
    if (found !== ids.length) throw new Error("Unknown vehicle id");
    return ids;
  }

  /** SPA */

  /** SSR */

  public async getAllProducts(): Promise<Product[]> {
    // DB: barcha mahsulotlar olinadi, eng yangisi birinchi (lean - oddiy JS obyekt qaytadi)
    // populate: productVehicles id'lari o'rniga mashinaning brand/model/yili ham olinadi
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
      // DB: products kolleksiyasiga yangi mahsulot yoziladi (schema qoidalari tekshiriladi)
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
      // DB: id bo'yicha mahsulot topilib, faqat yuborilgan maydonlari yangilanadi
      // new: true - yangilangan hujjat qaytadi, runValidators - enum/type qoidalari tekshiriladi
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
