import express, { NextFunction, Request, Response } from "express";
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
import Errors, { HttpCode, Message } from "./libs/Errors";

const MongoDBStore = ConnectMongoDB(session);
const store = new MongoDBStore({
  uri: String(process.env.MONGO_URL),
  collection: "sessions",
});

const app = express();

app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cors({ credentials: true, origin: CLIENT_URLS }));
app.use(cookieParser());
app.use(morgan(MORGAN_FORMAT));

app.use(
  session({
    secret: String(process.env.SESSION_SECRET),
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
    store: store,
    resave: false,
    saveUninitialized: false,
  }),
);

app.use(function (req, res, next) {
  const sessionInstance = req.session as T;
  res.locals.member = sessionInstance.member;
  next();
});

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use("/admin", routerAdmin);
app.use("/", router);

app.use(function (req: Request, res: Response) {
  res
    .status(HttpCode.NOT_FOUND)
    .json({ code: HttpCode.NOT_FOUND, message: Message.NO_DATA_FOUND });
});

app.use(function (err: any, req: Request, res: Response, next: NextFunction) {
  console.log("Error, app:", err);
  if (err?.type === "entity.parse.failed" || err?.name === "MulterError") {
    res
      .status(HttpCode.BAD_REQUEST)
      .json({ code: HttpCode.BAD_REQUEST, message: Message.INVALID_BODY });
  } else if (err instanceof Errors) {
    res.status(err.code).json({ code: err.code, message: err.message });
  } else {
    res.status(Errors.standard.code).json(Errors.standard);
  }
});

export default app;
