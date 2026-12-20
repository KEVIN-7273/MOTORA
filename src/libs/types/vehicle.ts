import mongoose from "mongoose";

export interface Vehicle {
  _id: mongoose.Types.ObjectId;
  vehicleBrand: string;
  vehicleModel: string;
  vehicleYear: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface VehicleInput {
  vehicleBrand: string;
  vehicleModel: string;
  vehicleYear: number;
}

export interface VehicleUpdateInput {
  vehicleBrand?: string;
  vehicleModel?: string;
  vehicleYear?: number;
}
