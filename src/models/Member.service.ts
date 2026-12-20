import mongoose from "mongoose";
import MemberModel from "../schema/Member.model";
import {
  LoginInput,
  Member,
  MemberInput,
  MemberUpdateInput,
} from "../libs/types/member";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { MemberStatus, MemberType } from "../libs/enums/member.enum";
import * as bcrypt from "bcryptjs";
import { shapeIntoMongooseObjectId } from "../libs/utils/config";

class MemberService {
  private readonly memberModel;

  constructor() {
    this.memberModel = MemberModel;
  }

  /** SPA */

  public async getStore(): Promise<Member> {
    // DB: do'kon egasi (ADMIN) olinadi - faqat do'konning ochiq ma'lumotlari
    const result = await this.memberModel
      .findOne(
        { memberType: MemberType.ADMIN },
        {
          memberNick: 1,
          memberPhone: 1,
          memberAddress: 1,
          memberDesc: 1,
          memberImage: 1,
        },
      )
      .lean()
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result;
  }

  public async signup(input: MemberInput): Promise<Member> {
    const salt = await bcrypt.genSalt();
    input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

    try {
      // DB: members kolleksiyasiga yangi USER yoziladi (nick/phone takrorlansa xato)
      const result = await this.memberModel.create(input);
      const member = result.toJSON() as Member;
      member.memberPassword = "";
      return member;
    } catch (err) {
      console.error("Error, model:signup", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.USED_NICK_PHONE);
    }
  }

  public async login(input: LoginInput): Promise<Member> {
    // DB: nick bo'yicha o'chirilmagan (DELETE emas) a'zo qidiriladi, nick, parol (hash) va status olinadi
    const member = await this.memberModel
      .findOne(
        {
          memberNick: input.memberNick,
          memberStatus: { $ne: MemberStatus.DELETE },
        },
        { memberNick: 1, memberPassword: 1, memberStatus: 1 },
      )
      .exec();
    if (!member) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);

    const isMatch = await bcrypt.compare(
      input.memberPassword,
      member.memberPassword!,
    );
    if (!isMatch) {
      throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
    }

    // BLOCK paroldan keyin tekshiriladi: parolni bilmagan odamga hisob holati ochilmaydi
    if (member.memberStatus === MemberStatus.BLOCK) {
      throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
    }

    // DB: a'zoning to'liq ma'lumoti (parolsiz) qayta olinadi
    return (await this.memberModel.findById(member._id).lean().exec())!;
  }

  public async checkActiveMember(
    memberId: mongoose.Types.ObjectId,
  ): Promise<void> {
    // DB: a'zo hali ham ACTIVE ekani tekshiriladi (token amal qilib turganda BLOCK bo'lgan bo'lishi mumkin)
    const isActive = await this.memberModel.exists({
      _id: memberId,
      memberStatus: MemberStatus.ACTIVE,
    });
    if (!isActive) throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
  }

  public async getMemberDetail(member: Member): Promise<Member> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    // DB: token'dagi id bo'yicha faqat ACTIVE a'zo olinadi (BLOCK/DELETE bo'lsa topilmaydi)
    const result = await this.memberModel
      .findOne({ _id: memberId, memberStatus: MemberStatus.ACTIVE })
      .lean()
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result;
  }

  public async updateMember(
    member: Member,
    input: MemberUpdateInput,
  ): Promise<Member> {
    const memberId = shapeIntoMongooseObjectId(member._id);

    // faqat a'zo o'zi o'zgartira oladigan maydonlar olinadi (memberType, status, points, parol emas)
    const update: Partial<MemberUpdateInput> = {};
    const nick = input.memberNick?.trim();
    const phone = input.memberPhone?.trim();
    if (nick) update.memberNick = nick; // bo'sh nick/telefon yozilmaydi
    if (phone) update.memberPhone = phone;
    if (typeof input.memberAddress === "string")
      update.memberAddress = input.memberAddress.trim();
    if (typeof input.memberDesc === "string")
      update.memberDesc = input.memberDesc.trim();
    if (input.memberImage) update.memberImage = input.memberImage;

    let result;
    try {
      // DB: faqat ACTIVE a'zoning ruxsat etilgan maydonlari yangilanadi
      result = await this.memberModel
        .findOneAndUpdate(
          { _id: memberId, memberStatus: MemberStatus.ACTIVE },
          update,
          { new: true, runValidators: true },
        )
        .lean()
        .exec();
    } catch (err: any) {
      console.error("Error, model:updateMember", err);
      if (err?.code === 11000)
        throw new Errors(HttpCode.BAD_REQUEST, Message.USED_NICK_PHONE);
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);
    }
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result;
  }

  public async addUserPoint(
    member: Member,
    point: number,
  ): Promise<Member | null> {
    const memberId = shapeIntoMongooseObjectId(member._id);

    // DB: faqat ACTIVE USER'ning ballari oshiriladi
    return await this.memberModel
      .findOneAndUpdate(
        {
          _id: memberId,
          memberType: MemberType.USER,
          memberStatus: MemberStatus.ACTIVE,
        },
        { $inc: { memberPoints: point } },
        { new: true },
      )
      .lean()
      .exec();
  }

  public async getTopUsers(): Promise<Member[]> {
    // DB: eng ko'p balli 4 ta faol USER olinadi (faqat ochiq maydonlar - telefon, manzil chiqmaydi)
    const result = await this.memberModel
      .find(
        {
          memberType: MemberType.USER,
          memberStatus: MemberStatus.ACTIVE,
          memberPoints: { $gte: 1 },
        },
        { memberNick: 1, memberImage: 1, memberPoints: 1 },
      )
      .sort({ memberPoints: -1, createdAt: 1 })
      .limit(4)
      .lean()
      .exec();

    return result as Member[];
  }

  /** SSR */

  public async processSignup(input: MemberInput): Promise<Member> {
    // DB: bazada ADMIN bor-yo'qligi tekshiriladi (faqat bitta admin bo'ladi)
    const exist = await this.memberModel
      .findOne({ memberType: MemberType.ADMIN })
      .exec();
    if (exist) throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

    const salt = await bcrypt.genSalt();
    input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

    try {
      // DB: members kolleksiyasiga yangi ADMIN yoziladi
      const result = await this.memberModel.create(input);
      result.memberPassword = "";
      return result;
    } catch (err) {
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }

  public async processLogin(input: LoginInput): Promise<Member> {
    // DB: nick bo'yicha faqat ADMIN qidiriladi, nick va parol (hash) olinadi
    const member = await this.memberModel
      .findOne(
        { memberNick: input.memberNick, memberType: MemberType.ADMIN }, // faqat admin kira oladi
        { memberNick: 1, memberPassword: 1 },
      )
      .exec();
    if (!member) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);

    const isMatch = await bcrypt.compare(
      input.memberPassword,
      member.memberPassword!,
    );
    if (!isMatch) {
      throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
    }

    // DB: adminning to'liq ma'lumoti (parolsiz) qayta olinadi
    return (await this.memberModel.findById(member._id).exec())!;
  }

  public async hasAdmin(): Promise<boolean> {
    // DB: bazada ADMIN bor-yo'qligi tekshiriladi (faqat true/false qaytadi)
    const exist = await this.memberModel
      .exists({ memberType: MemberType.ADMIN })
      .exec();
    return !!exist;
  }

  public async getUsers(): Promise<Member[]> {
    // DB: faqat USER turidagi a'zolar olinadi (admin kirmaydi), eng yangisi birinchi
    const result = await this.memberModel
      .find({ memberType: MemberType.USER })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return result as Member[];
  }

  public async updateChosenUser(input: MemberUpdateInput): Promise<Member> {
    let result;
    try {
      // DB: faqat USER topilib, faqat statusi yangilanadi (memberType/parol o'zgarmaydi)
      result = await this.memberModel
        .findOneAndUpdate(
          {
            _id: shapeIntoMongooseObjectId(input._id),
            memberType: MemberType.USER,
          },
          { memberStatus: input.memberStatus },
          { new: true, runValidators: true },
        )
        .lean()
        .exec();
    } catch (err) {
      console.error("Error, model:updateChosenUser:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);
    }
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.UPDATE_FAILED);
    return result as Member;
  }
}

export default MemberService;
