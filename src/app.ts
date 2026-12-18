import express from "express";
import path from "path";
import router from "./router";
import routerAdmin from "./router-admin";
import morgan from "morgan";
import { MORGAN_FORMAT } from "./libs/config";

/** 1-ENTRANCE **/

const app = express();
console.log("__dirname:", __dirname);

app.use(express.static(path.join(__dirname, "public"))); // public papkasini static folder qildik
app.use(express.urlencoded({ extended: true })); // forma orqali kelgan datani o'qish
app.use(express.json()); // REST API body'da kelgan JSON datani o'qish
app.use(morgan(MORGAN_FORMAT)); // har bir so'rovni konsolga yozish

/** 2-SESSIONS **/

/** 3-VIEWS **/
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

/** 4-ROUTERS **/
app.use("/admin", routerAdmin); // BSSR: EJS
app.use("/", router); // SPA: React // Middleware Design Pattern => faqatgina "/" manzil bilan ishlamoqda

export default app; // module.exports = app
