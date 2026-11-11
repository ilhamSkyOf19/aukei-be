import { NextFunction, Request, Response } from "express";
import { ResponseTempoWithPelangganWithMetaType } from "../models/tempo.model";
import { ShadowTempoServices } from "../services/shadowTempo.service";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PaginationType } from "../models/pagination.model";

export class ShadowTempoControllers {
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTempoWithPelangganWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          status: Lowercase<TEMPO_STATUS_TYPE>;
        };
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowId } = res.locals.validatedParams;
      const { status, limit, page, search, sort } = res.locals.validatedQuery;

      const service = await ShadowTempoServices.findWithPelanggan({
        shadowFeatureId: shadowId,
        ...(status && {
          status: status.toUpperCase() as TEMPO_STATUS_TYPE,
        }),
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
}
