import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import { AdminRequest } from "../libs/types/member";
import { VehicleInput } from "../libs/types/vehicle";
import VehicleService from "../models/Vehicle.service";

const vehicleService = new VehicleService();

const vehicleController: T = {};

/** SPA */

vehicleController.getVehicles = async (req: Request, res: Response) => {
  try {
    console.log("getVehicles");
    const result = await vehicleService.getVehicles();

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getVehicles:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

/** SSR */

vehicleController.getAllVehicles = async (req: Request, res: Response) => {
  try {
    console.log("getAllVehicles");
    const data = await vehicleService.getAllVehicles();
    res.render("vehicles", { vehicles: data });
  } catch (err) {
    console.log("Error, getAllVehicles:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

vehicleController.createNewVehicle = async (
  req: AdminRequest,
  res: Response,
) => {
  try {
    console.log("createNewVehicle");
    const data: VehicleInput = req.body;
    await vehicleService.createNewVehicle(data);

    res.send(
      `<script>alert("Successful creation"); window.location.replace("/admin/vehicle/all");</script>`,
    );
  } catch (err) {
    console.log("Error, createNewVehicle:", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
    const text = JSON.stringify(message).replace(/</g, "\\u003c");
    res.send(
      `<script>alert(${text}); window.location.replace("/admin/vehicle/all");</script>`,
    );
  }
};

vehicleController.updateChosenVehicle = async (
  req: AdminRequest,
  res: Response,
) => {
  try {
    console.log("updateChosenVehicle");
    const id = req.params.id;
    const result = await vehicleService.updateChosenVehicle(id, req.body);
    res.status(HttpCode.OK).json({ data: result });
  } catch (err) {
    console.log("Error, updateChosenVehicle:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

export default vehicleController;
