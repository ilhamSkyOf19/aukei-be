import { Request, Response, NextFunction } from "express";

import {
  CreateShadowTransactionType,
  ResponseCreateShadowTransactionType,
} from "../models/shadowTransaction.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ShadowTransactionServices } from "../services/shadowTransaction.service";

export class ShadowTransactionControllers {
  static async create(
    req: Request<{}, {}, CreateShadowTransactionType>,
    res: Response<
      ResponseStructure<ResponseCreateShadowTransactionType | null>
    >,
    next: NextFunction,
  ) {
    try {
      const { shadowFeatureId, startDate, endDate } = req.body;

      const service = await ShadowTransactionServices.create({
        shadowFeatureId,
        startDate,
        endDate,
      });

      return ResponseResult.success<ResponseCreateShadowTransactionType | null>(
        service,
        res,
        201,
        "success create shadow transactions",
      );
    } catch (error) {
      next(error);
    }
  }
}
