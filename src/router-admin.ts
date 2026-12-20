import express from "express";
const routerAdmin = express.Router();
import adminController from "./controllers/admin.controller";
import productController from "./controllers/product.controller";
import vehicleController from "./controllers/vehicle.controller";
import makeUploader from "./libs/utils/uploader";

routerAdmin.use(adminController.checkAdminExists);

routerAdmin.get("/", adminController.goHome);

/* Admin */
routerAdmin
  .get("/login", adminController.getLogin)
  .post("/login", adminController.processLogin);

routerAdmin
  .get("/signup", adminController.getSignup)
  .post(
    "/signup",
    makeUploader("members").single("memberImage"),
    adminController.processSignup,
  );

routerAdmin.get("/logout", adminController.logout);
routerAdmin.get("/check-me", adminController.checkAuthSession);

/* Product */
routerAdmin.get(
  "/product/all",
  adminController.verifyAdmin,
  productController.getAllProducts,
);
routerAdmin.post(
  "/product/create",
  adminController.verifyAdmin,
  makeUploader("products").array("productImages"),
  productController.createNewProduct,
);
routerAdmin.post(
  "/product/:id",
  adminController.verifyAdmin,
  productController.updateChosenProduct,
);

/* Vehicle */
routerAdmin.get(
  "/vehicle/all",
  adminController.verifyAdmin,
  vehicleController.getAllVehicles,
);
routerAdmin.post(
  "/vehicle/create",
  adminController.verifyAdmin,
  vehicleController.createNewVehicle,
);
routerAdmin.post(
  "/vehicle/:id",
  adminController.verifyAdmin,
  vehicleController.updateChosenVehicle,
);

/* User */
routerAdmin.get(
  "/user/all",
  adminController.verifyAdmin,
  adminController.getUsers,
);
routerAdmin.post(
  "/user/edit",
  adminController.verifyAdmin,
  adminController.updateChosenUser,
);

export default routerAdmin;
