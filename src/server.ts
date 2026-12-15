import dotenv from "dotenv";
dotenv.config();

// CLUSTER => DATABASE => COLLECTION => DOCUMENT

import mongoose from "mongoose";

mongoose.set("strictQuery", false);

mongoose
  .connect(process.env.MONGO_URL as string, {})
  .then((data) => {
    console.log("MongoDB connection succeed");
    const PORT = process.env.PORT ?? 3003;
  })
  .catch((err) => console.log("Error on connection MongoDB:", err.message));
