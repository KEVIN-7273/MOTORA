import { NextFunction, Request, Response } from "express";
import { T } from "../libs/types/common";
import MemberService from "../models/Member.service";
import {
  ExtendedRequest,
  LoginInput,
  Member,
  MemberInput,
  MemberUpdateInput,
} from "../libs/types/member";
import { MemberType } from "../libs/enums/member.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import AuthService from "../models/Auth.service";
import { AUTH_TIMER } from "../libs/utils/config";
import { toUrlPath } from "../libs/utils/uploader";

const memberService = new MemberService();
const authService = new AuthService();

const memberController: T = {};

memberController.getStore = async (req: Request, res: Response) => {
  try {
    console.log("getStore");
    const result = await memberService.getStore();

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getStore:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

memberController.signup = async (req: Request, res: Response) => {
  try {
    console.log("signup");
    const input: MemberInput = req.body;
    input.memberType = MemberType.USER; // React orqali faqat USER ro'yxatdan o'tadi

    const result: Member = await memberService.signup(input);
    const token = await authService.createToken(result);

    // token faqat httpOnly cookie'da yuboriladi - sahifadagi JS uni o'qiy olmaydi
    res.cookie("accessToken", token, {
      maxAge: AUTH_TIMER * 3600 * 1000, // 24 soat (ms)
      httpOnly: true,
    });

    res.status(HttpCode.CREATED).json({ member: result });
  } catch (err) {
    console.log("Error, signup:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

memberController.login = async (req: Request, res: Response) => {
  try {
    console.log("login");
    const input: LoginInput = req.body;

    const result = await memberService.login(input);
    const token = await authService.createToken(result);

    // token faqat httpOnly cookie'da yuboriladi - sahifadagi JS uni o'qiy olmaydi
    res.cookie("accessToken", token, {
      maxAge: AUTH_TIMER * 3600 * 1000, // 24 soat (ms)
      httpOnly: true,
    });

    res.status(HttpCode.OK).json({ member: result });
  } catch (err) {
    console.log("Error, login:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

memberController.logout = (req: ExtendedRequest, res: Response) => {
  try {
    console.log("logout");
    // cookie qo'yilgandagi parametrlar bilan o'chiriladi
    res.clearCookie("accessToken", { httpOnly: true, path: "/" });
    res.status(HttpCode.OK).json({ logout: true });
  } catch (err) {
    console.log("Error, logout:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

memberController.getMemberDetail = async (
  req: ExtendedRequest,
  res: Response,
) => {
  try {
    console.log("getMemberDetail");
    const result = await memberService.getMemberDetail(req.member);

    res.status(HttpCode.OK).json({ member: result });
  } catch (err) {
    console.log("Error, getMemberDetail:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

memberController.updateMember = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("updateMember");
    const input: MemberUpdateInput = req.body;
    // rasm yo'li faqat yuklangan fayldan olinadi, body'dagi matn hisobga olinmaydi
    input.memberImage = req.file ? toUrlPath(req.file.path) : undefined;

    const result = await memberService.updateMember(req.member, input);

    res.status(HttpCode.OK).json({ member: result });
  } catch (err) {
    console.log("Error, updateMember:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

memberController.getTopUsers = async (req: Request, res: Response) => {
  try {
    console.log("getTopUsers");
    const result = await memberService.getTopUsers();

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getTopUsers:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

/** Middlewares **/

// token majburiy: bo'lmasa yoki yaroqsiz bo'lsa 401
memberController.verifyAuth = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies["accessToken"];
    if (!token)
      throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);

    req.member = await authService.checkAuth(token);
    next();
  } catch (err) {
    console.log("Error, verifyAuth:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

// token ixtiyoriy: bor bo'lsa req.member to'ldiriladi, bo'lmasa ham davom etadi
memberController.retrieveAuth = async (
  req: ExtendedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies["accessToken"];
    if (token) req.member = await authService.checkAuth(token);
  } catch (err) {
    console.log("Error, retrieveAuth:", err);
  }
  next();
};

export default memberController;
