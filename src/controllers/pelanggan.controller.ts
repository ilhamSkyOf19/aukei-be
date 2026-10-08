import { NextFunction, Request, Response } from "express";
import {
  CreatePelangganType,
  ResponsePelangganForKeranjangWithMetaType,
  ResponsePelangganType,
  ResponsePelangganWithMetaType,
  ResponsePelangganWithRiwayatAndMetaType,
  UpdatePelangganType,
} from "../models/pelanggan.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PelangganServices } from "../services/pelanggan.service";
import { PaginationType } from "../models/pagination.model";

export class PelangganControllers {
  static async create(
    req: Request<{}, {}, CreatePelangganType>,
    res: Response<ResponseStructure<ResponsePelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const { nama, noWa } = req.body;

      const service = await PelangganServices.create({
        nama: nama.trim(),
        noWa: noWa?.trim() ?? "-",
      });

      //   check
      if (!service)
        return ResponseResult.error(res, 400, "gagal membuat pelanggan");

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        201,
        "success create pelanggan",
      );
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request<{}, {}, UpdatePelangganType>,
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

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "success update pelanggan",
      );
    } catch (error) {
      next(error);
    }
  }

  // update is active
  static async updateIsActive(
    req: Request<{}, {}, { status: boolean }>,
    res: Response<
      ResponseStructure<ResponsePelangganType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const id = res?.locals.validatedParams.id;

      // get body
      const status = req.body.status;

      // call service
      const service = await PelangganServices.updateActive({ id, status });

      // check status
      if (!service)
        return ResponseResult.error(res, 400, "pelanggan tidak ditemukan");

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "pelanggan berhasil diupdate",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      const service = await PelangganServices.findById(id);

      if (!service) {
        return ResponseResult.error(res, 404, "pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "success get pelanggan",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findTanpaNama(
    _req: Request,
    res: Response<ResponseStructure<ResponsePelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await PelangganServices.findTanpaNama();

      if (!service) {
        return ResponseResult.error(res, 404, "pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponsePelangganType | null>(
        service,
        res,
        200,
        "success get pelanggan",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganWithMetaType | null>,
      {
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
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
      );
    } catch (error) {
      next(error);
    }
  }

  // find all with riwayat
  static async findAllWithRiwayat(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganWithRiwayatAndMetaType | null>,
      {
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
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
      );
    } catch (error) {
      next(error);
    }
  }

  static async findAllForKeranjang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganForKeranjangWithMetaType | null>,
      {
        validatedQuery: Pick<PaginationType, "page" | "search">;
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { page, search } = res.locals.validatedQuery;

      const service = await PelangganServices.findAllForKeranjang({
        page,
        search,
      });

      return ResponseResult.success<ResponsePelangganForKeranjangWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      const service = await PelangganServices.delete(id);

      if (!service) {
        return ResponseResult.error(res, 404, "pelanggan tidak ditemukan");
      }

      return ResponseResult.successNoContent(res, "success delete pelanggan");
    } catch (error) {
      next(error);
    }
  }

  // delete many
  static async deleteMany(
    req: Request<{}, {}, { ids: number[] }>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const ids = req.body.ids;

      // check data
      const checkExisting = await PelangganServices.checkManyByIds(ids);

      if (!checkExisting)
        return ResponseResult.error(res, 404, "pelanggan tidak ditemukan", [
          "not_existing",
        ]);

      await PelangganServices.deleteMany(ids);

      return ResponseResult.successNoContent(res, "success delete pelanggan");
    } catch (error) {
      next(error);
    }
  }
}
