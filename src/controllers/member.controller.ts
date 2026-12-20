import { Request, Response } from "express";
import { T } from "../libs/types/common";
import MemberService from "../models/Member.service";
import { LoginInput, Member, MemberInput } from "../libs/types/member";
import { MemberType } from "../libs/enums/member.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import AuthService from "../models/Auth.service";
import { AUTH_TIMER } from "../libs/utils/config";

const memberService = new MemberService();
const authService = new AuthService();

const memberController: T = {};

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

memberController.verifyAuth = async (req: Request, res: Response) => {
  try {
    const token = req.cookies["accessToken"];
    if (!token)
      throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);

    const member = await authService.checkAuth(token);

    res.status(HttpCode.OK).json({ member: member });
  } catch (err) {
    console.log("Error, verifyAuth:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

export default memberController;
