import { NextFunction, Request, Response } from "express";
import {
  RequestCreatePelangganType,
  RequestUpdatePelangganType,
  ResponsePelangganType,
  ResponsePelangganWithMetaType,
  ResponsePelangganKeranjangWithMetaType,
  ResponsePelangganWithRiwayatAndMetaType,
} from "../models/pelanggan.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PelangganServices } from "../services/pelanggan.service";
import { PaginationType } from "../models/pagination.model";

export class PelangganControllers {
  // CREATE
  static async create(
    req: Request<{}, {}, RequestCreatePelangganType>,
    res: Response<ResponseStructure<ResponsePelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const { nama, noWa } = req.body;

      const service = await PelangganServices.create({
        nama: nama.trim(),
        noWa: noWa?.trim() ?? "-",
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat data pelanggan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        201,
        "Pelanggan berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdatePelangganType>,
    res: Response<
      ResponseStructure<ResponsePelangganType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await PelangganServices.update({
        id,
        req: req.body,
      });

      if (!service) {
        return ResponseResult.error(res, 404, "Data pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "Data pelanggan berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE STATUS AKTIF
  static async updateIsActive(
    req: Request<{}, {}, { status: boolean }>,
    res: Response<
      ResponseStructure<ResponsePelangganType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { status } = req.body;

      const service = await PelangganServices.updateActive({
        id,
        status,
      });

      if (!service) {
        return ResponseResult.error(res, 404, "Data pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "Status pelanggan berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND BY ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await PelangganServices.findById(id);

      if (!service) {
        return ResponseResult.error(res, 404, "Data pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "Data pelanggan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND PELANGGAN TANPA NAMA
  static async findTanpaNama(
    _req: Request,
    res: Response<ResponseStructure<ResponsePelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await PelangganServices.findTanpaNama();

      if (!service) {
        return ResponseResult.error(res, 404, "Data pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "Data pelanggan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort } = res.locals.validatedQuery;

      const service = await PelangganServices.findAll({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponsePelangganWithMetaType | null>(
        service,
        res,
        200,
        "Data pelanggan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL WITH RIWAYAT
  static async findAllWithRiwayat(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganWithRiwayatAndMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort } = res.locals.validatedQuery;

      const service = await PelangganServices.findAllWithRiwayat({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponsePelangganWithRiwayatAndMetaType | null>(
        service,
        res,
        200,
        "Data riwayat pelanggan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL FOR KERANJANG
  static async findAllForKeranjang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganKeranjangWithMetaType | null>,
      {
        validatedQuery: Pick<PaginationType, "page" | "search">;
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { page, search } = res.locals.validatedQuery;

      const service = await PelangganServices.findAllForKeranjang({
        page,
        search,
      });

      return ResponseResult.success<ResponsePelangganKeranjangWithMetaType | null>(
        service,
        res,
        200,
        "Data pelanggan untuk keranjang berhasil dimuat",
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

      const service = await PelangganServices.delete(id);

      if (!service) {
        return ResponseResult.error(res, 404, "Data pelanggan tidak ditemukan");
      }

      return ResponseResult.successNoContent(res, "Pelanggan berhasil dihapus");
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

      const checkExisting = await PelangganServices.checkManyByIds(ids);

      if (!checkExisting) {
        return ResponseResult.error(
          res,
          404,
          "Satu atau beberapa data pelanggan tidak ditemukan",
          ["not_existing"],
        );
      }

      await PelangganServices.deleteMany(ids);

      return ResponseResult.successNoContent(
        res,
        "Data pelanggan berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
