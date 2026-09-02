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
      // get role
      const role = req?.data?.role;

      // service
      const service = await RiwayatStockOpnameServices.findAllForHighlight({
        role: role!,
      });

      // return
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
      {
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get role
      const role = req?.data?.role;

      // get query
      const query = res.locals.validatedQuery;

      // service
      const service = await RiwayatStockOpnameServices.findAllForNotifikasi({
        role: role!,
        query,
      });

      // return
      return ResponseResult.success<ResponseRiwayatStockOpnameForNotifikasiWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
