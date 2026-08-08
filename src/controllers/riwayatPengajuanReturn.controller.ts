import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponseRiwayatPengajuanReturnForHighlightType,
  ResponseRiwayatPengajuanReturnType,
  ResponseRiwayatPengajuanReturnWithMetaType,
} from "../models/riwayatPengajuanReturn.model";
import { PaginationType } from "../models/pagination.model";
import { AuthRequest } from "../types/request.type";
import { RiwayatPengajuanReturnServices } from "../services/riwayatPengajuanReturn.service";

export class RiwayatPengajuanReturnControllers {
  // find all
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatPengajuanReturnWithMetaType | null>,
      { validatedQuery: PaginationType; validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // service
      const service = await RiwayatPengajuanReturnServices.findAll({
        returnTransactionId: res.locals.validatedParams.id,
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

  // find all highlight
  static async findAllForHighlight(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRiwayatPengajuanReturnForHighlightType[] | null>
    >,
    next: NextFunction,
  ) {
    try {
      // get role
      const role = req?.data?.role;

      // service
      const service = await RiwayatPengajuanReturnServices.findAllForHighlight({
        role: role!,
      });

      // return
      return ResponseResult.success<
        ResponseRiwayatPengajuanReturnForHighlightType[] | null
      >(service, res);
    } catch (error) {
      next(error);
    }
  }
}
