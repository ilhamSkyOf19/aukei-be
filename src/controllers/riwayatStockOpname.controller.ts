import { NextFunction, Response } from "express";
import { RiwayatStockOpnameServices } from "../services/riwayatStockOpname.service";
import { AuthRequest } from "../types/request.type";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponseRiwayatStockOpnameForHighlightType,
  ResponseRiwayatStockOpnameForNotifikasiWithMetaType,
} from "../models/riwayatStockOpname.model";
import { PaginationType } from "../models/pagination.model";

export class RiwayatStockOpnameControllers {
  static async findAllForHighlight(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRiwayatStockOpnameForHighlightType[] | null>
    >,
    next: NextFunction,
  ) {
    try {
      const service = await RiwayatStockOpnameServices.findAllForHighlight({
        role: req.data?.role!,
      });

      return ResponseResult.success<
        ResponseRiwayatStockOpnameForHighlightType[] | null
      >(service, res);
    } catch (error) {
      next(error);
    }
  }

  static async findAllForNotifikasi(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRiwayatStockOpnameForNotifikasiWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      const service = await RiwayatStockOpnameServices.findAllForNotifikasi({
        role: req.data?.role!,
        query: res.locals.validatedQuery,
      });

      return ResponseResult.success<ResponseRiwayatStockOpnameForNotifikasiWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
