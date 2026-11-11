import type { NextFunction, Request, Response } from "express";
import { PeriodeShadowServices } from "../services/periodeShadow.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  RequestCreatePeriodeShadowType,
  RequestUpdatePeriodeShadowType,
  ResponsePeriodeShadowType,
} from "../models/periodeShadow.model";

export class PeriodeShadowControllers {
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<Array<
        ResponsePeriodeShadowType & {
          lastGenerate?: Date | null;
        }
      > | null>
    >,
    next: NextFunction,
  ) {
    try {
      const data = await PeriodeShadowServices.findAll();

      return ResponseResult.success<Array<
        ResponsePeriodeShadowType & {
          lastGenerate?: Date | null;
        }
      > | null>(data, res, 200, "Data periode shadow berhasil dimuat");
    } catch (error) {
      next(error);
    }
  }

  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePeriodeShadowType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const data = await PeriodeShadowServices.findById({
        id,
      });

      return ResponseResult.success<ResponsePeriodeShadowType | null>(
        data,
        res,
        200,
        "Data periode shadow berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  static async create(
    req: Request<{}, {}, RequestCreatePeriodeShadowType>,
    res: Response<ResponseStructure<ResponsePeriodeShadowType | null>>,
    next: NextFunction,
  ) {
    try {
      const result = await PeriodeShadowServices.create({
        data: req.body,
      });

      return ResponseResult.success<ResponsePeriodeShadowType | null>(
        result,
        res,
        201,
        "Periode shadow berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request<{}, {}, RequestUpdatePeriodeShadowType>,
    res: Response<
      ResponseStructure<ResponsePeriodeShadowType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const result = await PeriodeShadowServices.update({
        id,
        data: req.body,
      });

      return ResponseResult.success<ResponsePeriodeShadowType | null>(
        result,
        res,
        200,
        "Periode shadow berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  static async delete(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePeriodeShadowType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      await PeriodeShadowServices.delete({
        id,
      });

      return ResponseResult.successNoContent(
        res,
        "Periode shadow berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
