import jwt from "jsonwebtoken";
import { AUTH_TIMER } from "../libs/utils/config";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { Member } from "../libs/types/member";

class AuthService {
  private readonly secretToken;

  constructor() {
    this.secretToken = process.env.SECRET_TOKEN as string;
  }

  public async createToken(payload: Member): Promise<string> {
    // JWT ichini har kim o'qiy oladi - parol maydoni tokenga yozilmaydi
    const { memberPassword, ...member } = payload;

    return new Promise((resolve, reject) => {
      const duration = `${AUTH_TIMER}h`;
      jwt.sign(
        member,
        this.secretToken,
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

  public async checkAuth(token: string): Promise<Member> {
    try {
      const result = jwt.verify(token, this.secretToken) as any;
      // iat/exp - JWT'ning texnik maydonlari, member'ga kirmaydi
      const { iat, exp, ...member } = result;
      return member as Member;
    } catch (err) {
      // soxta, buzilgan yoki muddati o'tgan token
      throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
    }
  }
}

export default AuthService;
