import jwt from "jsonwebtoken";
import { AUTH_TIMER } from "../libs/utils/config";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { Member } from "../libs/types/member";

class AuthService {
  constructor() {}

  public async createToken(payload: Member): Promise<string> {
    // JWT ichini har kim o'qiy oladi - parol maydoni tokenga yozilmaydi
    const { memberPassword, ...member } = payload;

    return new Promise((resolve, reject) => {
      const duration = `${AUTH_TIMER}h`;
      jwt.sign(
        member,
        process.env.SECRET_TOKEN as string,
        { expiresIn: duration },
        (err, token) => {
          if (err) {
            reject(
              new Errors(HttpCode.UNAUTHORIZED, Message.TOKEN_CREATION_FAILED),
            );
          } else resolve(token as string);
        },
      );
    });
  }
}

export default AuthService;
