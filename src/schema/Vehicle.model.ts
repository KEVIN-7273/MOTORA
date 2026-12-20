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
        // butun son, 1950 dan keyingi yilgacha (keyingi yil modellari ham bo'lishi mumkin)
        validator: (year: number) =>
          Number.isInteger(year) &&
          year >= 1950 &&
          year <= new Date().getFullYear() + 1,
        message: "vehicleYear must be an integer between 1950 and next year",
      },
    },
  },
  { timestamps: true }, // createdAt, updatedAt
);

vehicleSchema.index(
  { vehicleBrand: 1, vehicleModel: 1, vehicleYear: 1 },
  {
    unique: true, // bitta mashina (brand + model + yil) ikki marta kiritilmaydi
    collation: { locale: "en", strength: 2 }, // katta-kichik harf farqlanmaydi
  },
);

export default mongoose.model<Vehicle>("Vehicle", vehicleSchema);
