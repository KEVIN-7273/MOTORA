import express from "express";
import path from "path";
import router from "./router";
import routerAdmin from "./router-admin";
import morgan from "morgan";
import { CLIENT_URLS, MORGAN_FORMAT } from "./libs/utils/config";

import session from "express-session";
import ConnectMongoDB from "connect-mongodb-session";
import { T } from "./libs/types/common";
import cookieParser from "cookie-parser";
import cors from "cors";

const MongoDBStore = ConnectMongoDB(session);
// DB: sessionlar MongoDB'dagi "sessions" kolleksiyasida saqlanadi
const store = new MongoDBStore({
  uri: String(process.env.MONGO_URL),
  collection: "sessions",
});

/** 1-ENTRANCE **/

const app = express();

app.use(express.static(path.join(__dirname, "public"))); // public papkasini static folder qildik
app.use("/uploads", express.static(path.join(__dirname, "../uploads"))); // yuklangan rasmlarni brauzerga ochish
app.use(express.urlencoded({ extended: true })); // forma orqali kelgan datani o'qish
app.use(express.json()); // REST API body'da kelgan JSON datani o'qish
app.use(cors({ credentials: true, origin: CLIENT_URLS })); // faqat o'zimizning frontend cookie bilan so'rov yubora oladi
app.use(cookieParser()); // so'rovdagi cookie'larni (accessToken) o'qish
app.use(morgan(MORGAN_FORMAT)); // har bir so'rovni konsolga yozish

/** 2-SESSIONS **/
app.use(
  session({
    secret: String(process.env.SESSION_SECRET),
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 1 hafta
    },
    store: store,
    resave: false, // o'zgarmagan sessionni qayta saqlamaydi
    saveUninitialized: false, // bo'sh sessionni bazaga yozmaydi
  }),
);

app.use(function (req, res, next) {
  const sessionInstance = req.session as T;
  res.locals.member = sessionInstance.member; // EJS sahifalarda <%= member %> ishlatish uchun
  next();
});

/** 3-VIEWS **/
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

/** 4-ROUTERS **/
app.use("/admin", routerAdmin); // BSSR: EJS
app.use("/", router); // SPA: React // Middleware Design Pattern => faqatgina "/" manzil bilan ishlamoqda

export default app; // module.exports = app
