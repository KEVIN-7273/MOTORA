import Errors, { HttpCode, Message } from "../libs/Errors";
import {
  Vehicle,
  VehicleInput,
  VehicleUpdateInput,
} from "../libs/types/vehicle";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";
import VehicleModel from "../schema/Vehicle.model";

class VehicleService {
  private readonly vehicleModel;

  constructor() {
    this.vehicleModel = VehicleModel;
  }

  /** SPA */

  public async getVehicles(): Promise<Vehicle[]> {
    // DB: mashina tanlagichi uchun barcha mashinalar (faqat brand, model, yil) olinadi
    const result = await this.vehicleModel
      .find({}, { vehicleBrand: 1, vehicleModel: 1, vehicleYear: 1 })
      .sort({ vehicleBrand: 1, vehicleModel: 1, vehicleYear: -1 })
      .collation({ locale: "en", strength: 2 })
      .lean()
      .exec();
    return result as Vehicle[];
  }

  /** SSR */

  public async getAllVehicles(): Promise<Vehicle[]> {
    // DB: barcha mashinalar olinadi, brand -> model -> yil bo'yicha tartiblanadi
    const result = await this.vehicleModel
      .find()
      .sort({ vehicleBrand: 1, vehicleModel: 1, vehicleYear: -1 })
      .collation({ locale: "en", strength: 2 })
      .lean()
      .exec();
    return result as Vehicle[];
  }

  public async createNewVehicle(input: VehicleInput): Promise<Vehicle> {
    try {
      // DB: vehicles kolleksiyasiga yangi mashina yoziladi (takrorlansa unique index xato beradi)
      const result = await this.vehicleModel.create(input);
      return result.toJSON() as Vehicle;
    } catch (err) {
      console.error("Error, model:createNewVehicle:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }

  public async updateChosenVehicle(
    id: string,
    input: VehicleUpdateInput,
  ): Promise<Vehicle> {
    let result;
    try {
      // DB: id bo'yicha mashina topilib, faqat brand/model/yil yangilanadi (qoidalar tekshiriladi)
      result = await this.vehicleModel
        .findOneAndUpdate(
          { _id: shapeIntoMongooseObjectId(id) },
          {
            vehicleBrand: input.vehicleBrand,
            vehicleModel: input.vehicleModel,
            vehicleYear: input.vehicleYear,
          },
          { new: true, runValidators: true },
        )
        .lean()
        .exec();
    } catch (err) {
      console.error("Error, model:updateChosenVehicle:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);
    }
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.UPDATE_FAILED);
    return result as Vehicle;
  }
}

export default VehicleService;
