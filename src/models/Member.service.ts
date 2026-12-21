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

  public async getStore(): Promise<Member> {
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

    if (member.memberStatus === MemberStatus.BLOCK) {
      throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
    }

    return (await this.memberModel.findById(member._id).lean().exec())!;
  }

  public async checkActiveMember(
    memberId: mongoose.Types.ObjectId,
  ): Promise<void> {
    const isActive = await this.memberModel.exists({
      _id: memberId,
      memberStatus: MemberStatus.ACTIVE,
    });
    if (!isActive) throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
  }

  public async getMemberDetail(member: Member): Promise<Member> {
    const memberId = shapeIntoMongooseObjectId(member._id);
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

    const update: Partial<MemberUpdateInput> = {};
    const nick = input.memberNick?.trim();
    const phone = input.memberPhone?.trim();
    if (nick) update.memberNick = nick;
    if (phone) update.memberPhone = phone;
    if (typeof input.memberAddress === "string")
      update.memberAddress = input.memberAddress.trim();
    if (typeof input.memberDesc === "string")
      update.memberDesc = input.memberDesc.trim();
    if (input.memberImage) update.memberImage = input.memberImage;

    let result;
    try {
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

  public async processSignup(input: MemberInput): Promise<Member> {
    const exist = await this.memberModel
      .findOne({ memberType: MemberType.ADMIN })
      .exec();
    if (exist) throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

    const salt = await bcrypt.genSalt();
    input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

    try {
      const result = await this.memberModel.create(input);
      result.memberPassword = "";
      return result;
    } catch (err) {
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }

  public async processLogin(input: LoginInput): Promise<Member> {
    const member = await this.memberModel
      .findOne(
        { memberNick: input.memberNick, memberType: MemberType.ADMIN },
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

    return (await this.memberModel.findById(member._id).exec())!;
  }

  public async hasAdmin(): Promise<boolean> {
    const exist = await this.memberModel
      .exists({ memberType: MemberType.ADMIN })
      .exec();
    return !!exist;
  }

  public async getUsers(): Promise<Member[]> {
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
