import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  RequestCreatePegawaiType,
  RequestUpdatePegawaiType,
  ResponsePegawaiType,
  ResponsePegawaiWithPaginationType,
} from "../models/pegawai.model";
import { PaginationType } from "../models/pagination.model";
import { PegawaiServices } from "../services/pegawai.service";
import bcrypt from "bcryptjs";

export class PegawaiControllers {
  // FIND ALL
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePegawaiWithPaginationType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort } = res.locals.validatedQuery;

      const service = await PegawaiServices.findAll({
        query: {
          limit,
          page,
          search,
          sort,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data pegawai berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // CREATE
  static async create(
    req: Request<{}, {}, RequestCreatePegawaiType>,
    res: Response<ResponseStructure<ResponsePegawaiType | null>>,
    next: NextFunction,
  ) {
    try {
      const { nama, password, role, username } = req.body;

      const hashedPassword = await bcrypt.hash(password, 10);

      const service = await PegawaiServices.create({
        nama: nama.trim(),
        username: username.trim(),
        password: hashedPassword,
        role,
      });

      return ResponseResult.success<ResponsePegawaiType | null>(
        service,
        res,
        201,
        "Pegawai berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdatePegawaiType>,
    res: Response<
      ResponseStructure<ResponsePegawaiType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { nama, password, role, username } = req.body;

      let hashedPassword: string | undefined;

      if (password) {
        hashedPassword = await bcrypt.hash(password, 10);
      }

      const service = await PegawaiServices.update({
        id,
        req: {
          ...(nama !== undefined && { nama: nama.trim() }),
          ...(username !== undefined && { username: username.trim() }),
          ...(role !== undefined && { role }),
          password: hashedPassword,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Data pegawai tidak valid");
      }

      return ResponseResult.success<ResponsePegawaiType | null>(
        service,
        res,
        200,
        "Data pegawai berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE STATUS AKTIF
  static async updateIsActive(
    req: Request<{}, {}, { status: boolean }>,
    res: Response<
      ResponseStructure<ResponsePegawaiType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { status } = req.body;

      const service = await PegawaiServices.updateIsActive({
        id,
        status,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui status pegawai",
        );
      }

      return ResponseResult.success<ResponsePegawaiType | null>(
        service,
        res,
        200,
        "Status pegawai berhasil diperbarui",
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

      const service = await PegawaiServices.delete({ id });

      if (!service) {
        return ResponseResult.error(res, 400, "Data pegawai tidak valid");
      }

      return ResponseResult.success<null>(
        null,
        res,
        200,
        "Pegawai berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE MANY
  static async deleteMany(
    req: Request<{}, {}, { ids: number[] }>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { ids } = req.body;

      const service = await PegawaiServices.deleteMany({ ids });

      if (!service) {
        return ResponseResult.error(res, 400, "Data pegawai tidak valid");
      }

      return ResponseResult.success<null>(
        null,
        res,
        200,
        "Data pegawai berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
