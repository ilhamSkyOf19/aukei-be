import { NextFunction, Request, Response } from "express";
import {
  CreateJenisKeluarType,
  ResponseJenisKeluarType,
  UpdateJenisKeluarType,
} from "../models/jenisKeluar.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { JenisKeluarServices } from "../services/jenisKeluar.service";

export class JenisKeluarControllers {
  // find by id
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseJenisKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id } = res.locals.validatedParams;

      // call service
      const service = await JenisKeluarServices.findById(id);

      // return
      return ResponseResult.success(
        service,
        res,
        200,
        "Success get jenis keluar",
      );
    } catch (error) {
      next(error);
    }
  }
  // find all
  static async findAll(
    _req: Request,
    res: Response<ResponseStructure<ResponseJenisKeluarType[] | null>>,
    next: NextFunction,
  ) {
    try {
      // call service
      const service = await JenisKeluarServices.findAll();

      // return
      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all jenis keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // create
  static async create(
    req: Request<{}, {}, CreateJenisKeluarType>,
    res: Response<ResponseStructure<ResponseJenisKeluarType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const body = req.body;

      // call service
      const service = await JenisKeluarServices.create({
        nama: body.nama.trim().toLowerCase(),
      });

      // return
      return ResponseResult.success(
        service,
        res,
        201,
        "Success create jenis keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, Pick<UpdateJenisKeluarType, "nama">>,
    res: Response<
      ResponseStructure<ResponseJenisKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get body
      const body = req.body;

      // get params
      const { id } = res.locals.validatedParams;

      // find by id
      const findById = await JenisKeluarServices.findById(id);

      // not found
      if (!findById) {
        return ResponseResult.error(res, 404, "jenis keluar not found");
      }

      // call service
      const service = await JenisKeluarServices.update({
        id: id,
        nama: body?.nama?.trim().toLowerCase(),
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update jenis keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // delete
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id } = res.locals.validatedParams;

      // check
      const checkRelation =
        await JenisKeluarServices.checkJenisKeluarInBarang(id);

      if (checkRelation)
        return ResponseResult.error(
          res,
          400,
          "Jenis keluar tidak dapat dihapus karena memiliki relasi data barang keluar",
        );

      // get service
      await JenisKeluarServices.delete(id);

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }
}
