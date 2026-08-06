import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ResponseRiwayatPengajuanReturnWithMetaType } from "../models/riwayatPengajuanReturn.model";
import { PaginationType } from "../models/pagination.model";
import { AuthRequest } from "../types/request.type";
import { RiwayatPengajuanReturnServices } from "../services/riwayatPengajuanReturn.service";

export class RiwayatPengajuanReturnControllers {
  // find all
  static async findAll(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRiwayatPengajuanReturnWithMetaType | null>,
      { validatedQuery: PaginationType; validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get role
      const role = req.data?.role;

      // service
      const service = await RiwayatPengajuanReturnServices.findAll({
        returnTransactionId: res.locals.validatedParams.id,
        role: role!,
        query: res.locals.validatedQuery,
      });

      // return
      return ResponseResult.success<ResponseRiwayatPengajuanReturnWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
