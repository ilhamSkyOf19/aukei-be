import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponseStatistikTempo,
  ResponseTempoWithPelangganWithMetaType,
} from "../models/tempo.model";
import { PaginationType } from "../models/pagination.model";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { TempoServices } from "../services/tempo.service";

export class TempoControllers {
  // find tempo with pelanggan
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTempoWithPelangganWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          status: Lowercase<TEMPO_STATUS_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { status, limit, page, search, sort } = res.locals.validatedQuery;

      // call service

      const service = await TempoServices.findWithPelanggan({
        ...(status && { status: status.toUpperCase() as TEMPO_STATUS_TYPE }),
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponseTempoWithPelangganWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statsitik
  static async statistik(
    _req: Request,
    res: Response<ResponseStructure<ResponseStatistikTempo | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await TempoServices.statistik();

      return ResponseResult.success<ResponseStatistikTempo | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
