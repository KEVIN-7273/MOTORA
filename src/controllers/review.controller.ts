import { Request, Response } from "express";
import { T } from "../libs/types/common";
import { ExtendedRequest } from "../libs/types/member";
import { ReviewInput, ReviewInquiry } from "../libs/types/review";
import Errors, { HttpCode, Message } from "../libs/Errors";
import ReviewService from "../models/Review.service";

const reviewService = new ReviewService();

const reviewController: T = {};

reviewController.createReview = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("createReview");
    const input: ReviewInput = req.body;
    const result = await reviewService.createReview(req.member, input);

    res.status(HttpCode.CREATED).json(result);
  } catch (err) {
    console.log("Error, createReview:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

reviewController.getReviews = async (req: Request, res: Response) => {
  try {
    console.log("getReviews");
    const { productId, page, limit } = req.query;
    if (typeof productId !== "string" || !/^[0-9a-fA-F]{24}$/.test(productId))
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_QUERY);

    // noto'g'ri yoki berilmagan qiymatlar o'rniga standart qiymat olinadi
    const pageNum = Math.floor(Number(page));
    const limitNum = Math.floor(Number(limit));
    const inquiry: ReviewInquiry = {
      productId: productId,
      page:
        Number.isSafeInteger(pageNum) && pageNum >= 1
          ? Math.min(pageNum, 10000)
          : 1,
      limit:
        Number.isSafeInteger(limitNum) && limitNum >= 1
          ? Math.min(limitNum, 50)
          : 10,
    };

    const result = await reviewService.getReviews(inquiry);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getReviews:", err);
    if (err instanceof Errors) {
      res.status(err.code).json({ code: err.code, message: err.message });
    } else {
      res.status(Errors.standard.code).json(Errors.standard);
    }
  }
};

export default reviewController;
