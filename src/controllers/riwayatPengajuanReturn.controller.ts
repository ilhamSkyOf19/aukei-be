import { NextFunction, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponseRiwayatPengajuanReturnForHighlightType,
  ResponseRiwayatPengajuanReturnWithMetaType,
} from "../models/riwayatPengajuanReturn.model";
import { PaginationType } from "../models/pagination.model";
import { AuthRequest } from "../types/request.type";
import { RiwayatPengajuanReturnServices } from "../services/riwayatPengajuanReturn.service";

export class RiwayatPengajuanReturnControllers {
  // FIND ALL
  static async findAll(
    _req: unknown,
    res: Response<
      ResponseStructure<ResponseRiwayatPengajuanReturnWithMetaType | null>,
      { validatedQuery: PaginationType; validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const service = await RiwayatPengajuanReturnServices.findAll({
        returnTransactionId: res.locals.validatedParams.id,
        query: res.locals.validatedQuery,
      });

      return ResponseResult.success<ResponseRiwayatPengajuanReturnWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL FOR HIGHLIGHT
  static async findAllForHighlight(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRiwayatPengajuanReturnForHighlightType[] | null>
    >,
    next: NextFunction,
  ) {
    try {
      const role = req.data?.role;

      if (!role) {
        throw new Error("Peran pengguna tidak ditemukan");
      }

      const service = await RiwayatPengajuanReturnServices.findAllForHighlight({
        role,
      });

      return ResponseResult.success<
        ResponseRiwayatPengajuanReturnForHighlightType[] | null
      >(service, res);
    } catch (error) {
      next(error);
    }
  }
}
