import type { NextFunction, Request, Response } from "express";
import { AuthRequest } from "../types/request.type";
import { PeriodeShadowServices } from "../services/periodeShadow.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreatePeriodeShadowRequestType,
  ResponsePeriodeShadowType,
  UpdatePeriodeShadowRequestType,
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
      > | null>(data, res, 200, "Berhasil mengambil data periode shadow");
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
        "Berhasil mengambil data periode shadow",
      );
    } catch (error) {
      next(error);
    }
  }

  static async create(
    req: Request<{}, {}, CreatePeriodeShadowRequestType>,
    res: Response<ResponseStructure<ResponsePeriodeShadowType | null>>,
    next: NextFunction,
  ) {
    try {
      const data = req.body;

      const result = await PeriodeShadowServices.create({
        data,
      });

      return ResponseResult.success<ResponsePeriodeShadowType | null>(
        result,
        res,
        201,
        "Berhasil membuat periode shadow",
      );
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request<{}, {}, UpdatePeriodeShadowRequestType>,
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

      const data = req.body;

      const result = await PeriodeShadowServices.update({
        id,
        data,
      });

      return ResponseResult.success<ResponsePeriodeShadowType | null>(
        result,
        res,
        200,
        "Berhasil mengubah periode shadow",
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

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }
}
