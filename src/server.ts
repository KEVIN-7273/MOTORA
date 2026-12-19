import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import app from "./app";

// CLUSTER => DATABASE => COLLECTION => DOCUMENT

mongoose.set("strictQuery", false);

// DB: .env dagi MONGO_URL orqali MongoDB (motora bazasi) ga ulanadi
mongoose
  .connect(process.env.MONGO_URL as string, {})
  .then((data) => {
    console.log("MongoDB connection succeed");
    const PORT = process.env.PORT ?? 3001;
    app.listen(PORT, function () {
      console.info(`The server is running successfully on port: ${PORT}`);
      console.info(`Admin project on http://localhost:${PORT}/admin \n`);
    });
  })
  .catch((err) => console.log("Error on connection MongoDB:", err.message));
