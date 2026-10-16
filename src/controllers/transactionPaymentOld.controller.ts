import { NextFunction, Request, Response } from "express";
import { ResponseTransactionPaymentOldType } from "../models/transactionPaymentOld.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { TransactionPaymentOldServices } from "../services/transactionPaymentOld.service";

export class TransactionPaymentOldControllers {
  // upsert
  static async upsert(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionPaymentOldType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const transactionId = res.locals.validatedParams.id;

      const service = await TransactionPaymentOldServices.upsert(transactionId);

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }
}
