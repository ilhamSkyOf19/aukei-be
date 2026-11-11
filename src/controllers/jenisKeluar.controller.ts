import { NextFunction, Request, Response } from "express";
import {
  RequestCreateJenisKeluarType,
  RequestUpdateJenisKeluarType,
  ResponseJenisKeluarType,
} from "../models/jenisKeluar.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { JenisKeluarServices } from "../services/jenisKeluar.service";

export class JenisKeluarControllers {
  // FIND BY ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseJenisKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await JenisKeluarServices.findById(id);

      if (!service) {
        return ResponseResult.error(
          res,
          404,
          "Data jenis keluar tidak ditemukan",
        );
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Data jenis keluar berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL
  static async findAll(
    _req: Request,
    res: Response<ResponseStructure<ResponseJenisKeluarType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await JenisKeluarServices.findAll();

      return ResponseResult.success(
        service,
        res,
        200,
        "Data jenis keluar berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // CREATE
  static async create(
    req: Request<{}, {}, RequestCreateJenisKeluarType>,
    res: Response<ResponseStructure<ResponseJenisKeluarType | null>>,
    next: NextFunction,
  ) {
    try {
      const body = req.body;

      const service = await JenisKeluarServices.create({
        nama: body.nama.trim().toLowerCase(),
      });

      return ResponseResult.success(
        service,
        res,
        201,
        "Jenis keluar berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdateJenisKeluarType>,
    res: Response<
      ResponseStructure<ResponseJenisKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const body = req.body;

      const existingData = await JenisKeluarServices.findById(id);

      if (!existingData) {
        return ResponseResult.error(
          res,
          404,
          "Data jenis keluar tidak ditemukan",
        );
      }

      const service = await JenisKeluarServices.update({
        id,
        nama: body.nama?.trim().toLowerCase(),
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Jenis keluar berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const existingData = await JenisKeluarServices.findById(id);

      if (!existingData) {
        return ResponseResult.error(
          res,
          404,
          "Data jenis keluar tidak ditemukan",
        );
      }

      const checkRelation =
        await JenisKeluarServices.checkJenisKeluarInBarang(id);

      if (checkRelation) {
        return ResponseResult.error(
          res,
          400,
          "Jenis keluar tidak dapat dihapus karena masih digunakan pada data barang keluar",
        );
      }

      await JenisKeluarServices.delete(id);

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }
}
