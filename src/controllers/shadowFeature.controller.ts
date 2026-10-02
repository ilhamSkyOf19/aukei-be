import { NextFunction, Request, Response } from "express";
import {
  CreateShadowFeatureType,
  ResponseShadowFeatureType,
  UpdateIsActiveShadowFeatureType,
} from "../models/shadowFeature.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ShadowFeatureServices } from "../services/shadowFeature.service";

export class ShadowFeatureControllers {
  // create
  static async create(
    req: Request<{}, {}, CreateShadowFeatureType>,
    res: Response<ResponseStructure<ResponseShadowFeatureType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { nama } = req.body;

      // service
      const service = await ShadowFeatureServices.create({
        nama,
      });

      // return
      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        201,
        "Success create shadow feature",
      );
    } catch (error) {
      next(error);
    }
  }

  //   update activated
  static async updateIsActive(
    req: Request<{}, {}, UpdateIsActiveShadowFeatureType>,
    res: Response<
      ResponseStructure<ResponseShadowFeatureType | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get body
      const { activedAt, deactivedAt } = req.body;

      //   check
      if (activedAt) {
        const findIsActive = await ShadowFeatureServices.findActive();

        // deactived
        if (findIsActive) {
          await ShadowFeatureServices.updateIsActive({
            id: findIsActive.id,
            req: {
              deactivedAt: true,
            },
          });
        }
      }

      // service
      const service = await ShadowFeatureServices.updateIsActive({
        id,
        req: {
          activedAt,
          deactivedAt,
        },
      });

      // return
      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        200,
        "Success update shadow feature",
      );
    } catch (error) {
      next(error);
    }
  }

  //   find activated
  static async findActive(
    _req: Request,
    res: Response<ResponseStructure<ResponseShadowFeatureType | null>>,
    next: NextFunction,
  ) {
    try {
      // service
      const service = await ShadowFeatureServices.findActive();

      // return
      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        200,
        "Success get active shadow feature",
      );
    } catch (error) {
      next(error);
    }
  }

  //   find for choose
  static async findForChoose(
    _req: Request,
    res: Response<ResponseStructure<ResponseShadowFeatureType[] | null>>,
    next: NextFunction,
  ) {
    try {
      // call service
      const service = await ShadowFeatureServices.forChoose();

      return ResponseResult.success<ResponseShadowFeatureType[] | null>(
        service,
        res,
        200,
        "success get shadow feature",
      );
    } catch (error) {
      next(error);
    }
  }

  // update show navigation
  static async updateShowNavigation(
    req: Request<{}, {}, { showNavigation: boolean }>,
    res: Response<
      ResponseStructure<ResponseShadowFeatureType | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get body
      const { showNavigation } = req.body;

      // service
      const service = await ShadowFeatureServices.updateShowNavigation({
        id,
        req: {
          showNavigation,
        },
      });

      // return
      return ResponseResult.success<ResponseShadowFeatureType | null>(
        service,
        res,
        200,
        "Success update shadow feature",
      );
    } catch (error) {
      next(error);
    }
  }
}
