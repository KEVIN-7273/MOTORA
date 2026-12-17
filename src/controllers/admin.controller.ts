import { Request, Response } from "express";
import { T } from "../libs/types/common";
import MemberService from "../models/Member.service";

const adminController: T = {};

adminController.goHome = (req: Request, res: Response) => {
  try {
    res.send("MOTORA Admin Home Page");
  } catch (err) {
    console.log("Error, goHome:", err);
  }
};

adminController.getLogin = (req: Request, res: Response) => {
  try {
    res.send("Admin Login Page");
  } catch (err) {
    console.log("Error, getLogin:", err);
  }
};

adminController.getSignup = (req: Request, res: Response) => {
  try {
    res.send("Admin Signup Page");
  } catch (err) {
    console.log("Error, getSignup:", err);
  }
};

export default adminController;
