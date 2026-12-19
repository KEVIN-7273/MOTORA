import Errors, { HttpCode, Message } from "../libs/Errors";
import {
  Product,
  ProductInput,
  ProductUpdateInput,
} from "../libs/types/product";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import ProductModel from "../schema/Product.model";

class ProductService {
  private readonly productModel;

  constructor() {
    this.productModel = ProductModel;
  }

  /** SPA */

  /** SSR */

  public async getAllProducts(): Promise<Product[]> {
    // DB: barcha mahsulotlar olinadi, eng yangisi birinchi (lean - oddiy JS obyekt qaytadi)
    const result = await this.productModel
      .find()
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return result as Product[];
  }

  public async createNewProduct(input: ProductInput): Promise<Product> {
    try {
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
