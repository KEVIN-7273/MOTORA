import express from "express";
const routerAdmin = express.Router();
import adminController from "./controllers/admin.controller";

routerAdmin.get("/", adminController.goHome);

/* Admin */
routerAdmin
  .get("/login", adminController.getLogin)
  .post("/login", adminController.processLogin);

routerAdmin
  .get("/signup", adminController.getSignup)
  .post("/signup", adminController.processSignup);

/* Product */

/* Vehicle */

/* User */

export default routerAdmin;
