import { NextFunction, Request, Response } from "express";
import { T } from "../libs/types/common";
import MemberService from "../models/Member.service";
import { AdminRequest, LoginInput, MemberInput } from "../libs/types/member";
import { MemberType } from "../libs/enums/member.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { toUrlPath } from "../libs/utils/uploader";

const memberService = new MemberService();

const adminController: T = {};

adminController.goHome = (req: Request, res: Response) => {
  try {
    console.log("goHome");
    res.render("home");
    // send | json | redirect | end | render
  } catch (err) {
    console.log("Error, goHome:", err);
    res.redirect("/admin");
  }
};

adminController.getSignup = (req: Request, res: Response) => {
  try {
    console.log("getSignup");
    res.render("signup");
  } catch (err) {
    console.log("Error, getSignup:", err);
    res.redirect("/admin");
  }
};

adminController.getLogin = (req: Request, res: Response) => {
  try {
    console.log("getLogin");
    res.render("login");
  } catch (err) {
    console.log("Error, getLogin:", err);
    res.redirect("/admin");
  }
};

adminController.processSignup = async (req: AdminRequest, res: Response) => {
  try {
    console.log("processSignup");
    const file = req.file; // multer yuklagan rasm
    if (!file) throw new Errors(HttpCode.BAD_REQUEST, Message.NO_IMAGE);

    const newMember: MemberInput = req.body;
    newMember.memberImage = toUrlPath(file.path);
    newMember.memberType = MemberType.ADMIN;

    const result = await memberService.processSignup(newMember);

    req.session.member = result; // admin sessionga yoziladi
    req.session.save(function () { // DB: session "sessions" kolleksiyasiga yoziladi
      res.redirect("/admin/product/all");
    });
  } catch (err) {
    console.log("Error, processSignup:", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
    const text = JSON.stringify(message).replace(/</g, "\\u003c");
    res.send(
      `<script>alert(${text}); window.location.replace("/admin/signup");</script>`,
    );
  }
};

adminController.processLogin = async (req: AdminRequest, res: Response) => {
  try {
    console.log("processLogin");
    const input: LoginInput = req.body;

    const result = await memberService.processLogin(input);

    req.session.member = result; // admin sessionga yoziladi
    req.session.save(function () { // DB: session "sessions" kolleksiyasiga yoziladi
      res.redirect("/admin/product/all");
    });
  } catch (err) {
    console.log("Error, processLogin:", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
    const text = JSON.stringify(message).replace(/</g, "\\u003c");
    res.send(
      `<script>alert(${text}); window.location.replace("/admin/login");</script>`,
    );
  }
};

adminController.logout = async (req: AdminRequest, res: Response) => {
  try {
    console.log("logout");
    req.session.destroy(function () { // DB: session "sessions" kolleksiyasidan o'chiriladi
      res.redirect("/admin");
    });
  } catch (err) {
    console.log("Error, logout:", err);
    res.redirect("/admin");
  }
};

adminController.getUsers = async (req: Request, res: Response) => {
  try {
    console.log("getUsers");
    const result = await memberService.getUsers();
    res.render("users", { users: result });
  } catch (err) {
    console.log("Error, getUsers:", err);
    res.redirect("/admin/login");
  }
};

adminController.updateChosenUser = async (req: Request, res: Response) => {
  try {
    console.log("updateChosenUser");
    const result = await memberService.updateChosenUser(req.body);
    res.status(HttpCode.OK).json({ data: result });
  } catch (err) {
    console.log("Error, updateChosenUser:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

adminController.checkAuthSession = async (req: AdminRequest, res: Response) => {
  try {
    console.log("checkAuthSession");
    const message = req.session?.member
      ? `Hi, ${req.session.member.memberNick}`
      : Message.NOT_AUTHENTICATED;
    // JSON.stringify: matnni <script> ichiga xavfsiz qo'yish uchun (XSS himoyasi)
    const text = JSON.stringify(message).replace(/</g, "\\u003c");
    res.send(`<script>alert(${text})</script>`);
  } catch (err) {
    console.log("Error, checkAuthSession:", err);
    res.send(err);
  }
};

adminController.checkAdminExists = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    // login qilinmagan bo'lsa, admin bor-yo'qligi tekshiriladi (Signup menyusini yashirish uchun)
    res.locals.adminExists = req.session?.member
      ? true
      : await memberService.hasAdmin();
  } catch (err) {
    console.log("Error, checkAdminExists:", err);
    res.locals.adminExists = false;
  }
  next();
};

adminController.verifyAdmin = (
  req: AdminRequest,
  res: Response,
  next: NextFunction,
) => {
  if (req.session?.member?.memberType === MemberType.ADMIN) {
    req.member = req.session.member;
    next();
  } else {
    const text = JSON.stringify(Message.NOT_AUTHENTICATED).replace(/</g, "\\u003c");
    res.send(
      `<script>alert(${text}); window.location.replace("/admin/login");</script>`,
    );
  }
};

export default adminController;
