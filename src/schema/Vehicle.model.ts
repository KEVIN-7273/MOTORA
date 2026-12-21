import mongoose, { Schema } from "mongoose";
import { Vehicle } from "../libs/types/vehicle";

const vehicleSchema = new Schema<Vehicle>(
  {
    vehicleBrand: {
      type: String,
      required: true,
      trim: true,
    },

    vehicleModel: {
      type: String,
      required: true,
      trim: true,
    },

    vehicleYear: {
      type: Number,
      required: true,
      validate: {
        validator: (year: number) =>
          Number.isInteger(year) &&
          year >= 1950 &&
          year <= new Date().getFullYear() + 1,
        message: "vehicleYear must be an integer between 1950 and next year",
      },
    },
  },
  { timestamps: true },
);

vehicleSchema.index(
  { vehicleBrand: 1, vehicleModel: 1, vehicleYear: 1 },
  {
    unique: true,
    collation: { locale: "en", strength: 2 },
  },
);

export default mongoose.model<Vehicle>("Vehicle", vehicleSchema);
