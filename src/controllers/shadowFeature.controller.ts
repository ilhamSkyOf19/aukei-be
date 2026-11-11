import { NextFunction, Request, Response } from "express";
import {
  RequestCreateShadowFeatureType,
  RequestUpdateShadowFeatureStatusType,
  ResponseShadowFeatureType,
} from "../models/shadowFeature.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ShadowFeatureServices } from "../services/shadowFeature.service";

export class ShadowFeatureControllers {
  // CREATE
  static async create(
    req: Request<{}, {}, RequestCreateShadowFeatureType>,
    res: Response<ResponseStructure<ResponseShadowFeatureType | null>>,
    next: NextFunction,
  ) {
    try {
      const { nama } = req.body;

      const service = await ShadowFeatureServices.create({
        nama,
      });

      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        201,
        "Fitur bayangan berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE ACTIVE STATUS
  static async updateIsActive(
    req: Request<{}, {}, RequestUpdateShadowFeatureStatusType>,
    res: Response<
      ResponseStructure<ResponseShadowFeatureType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { activedAt, deactivedAt } = req.body;

      if (activedAt) {
        const findIsActive = await ShadowFeatureServices.findActive();

        if (findIsActive) {
          await ShadowFeatureServices.updateIsActive({
            id: findIsActive.id,
            req: {
              deactivedAt: true,
            },
          });
        }
      }

      const service = await ShadowFeatureServices.updateIsActive({
        id,
        req: {
          activedAt,
          deactivedAt,
        },
      });

      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        200,
        "Status fitur bayangan berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ACTIVE
  static async findActive(
    _req: Request,
    res: Response<ResponseStructure<ResponseShadowFeatureType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await ShadowFeatureServices.findActive();

      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        200,
        "Fitur bayangan aktif berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND FOR CHOOSE
  static async findForChoose(
    _req: Request,
    res: Response<ResponseStructure<ResponseShadowFeatureType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await ShadowFeatureServices.forChoose();

      return ResponseResult.success<ResponseShadowFeatureType[] | null>(
        service,
        res,
        200,
        "Daftar fitur bayangan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE SHOW NAVIGATION
  static async updateShowNavigation(
    req: Request<{}, {}, { showNavigation: boolean }>,
    res: Response<
      ResponseStructure<ResponseShadowFeatureType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { showNavigation } = req.body;

      const service = await ShadowFeatureServices.updateShowNavigation({
        id,
        req: {
          showNavigation,
        },
      });

      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        200,
        "Navigasi fitur bayangan berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }
}
