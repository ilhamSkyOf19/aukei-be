import { NextFunction, Request, Response } from "express";
import {
  RequestCreateKategoriProdukType,
  RequestUpdateKategoriProdukType,
  ResponseKategoriProdukType,
  ResponseKategoriProdukOptionType,
  ResponseKategoriProdukWithMetaType,
} from "../models/kategoriProduk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { KategoriProdukServices } from "../services/ketegoriProduk.service";
import { PaginationType } from "../models/pagination.model";

export class KategoriProdukController {
  // CREATE
  static async create(
    req: Request<{}, {}, RequestCreateKategoriProdukType>,
    res: Response<ResponseStructure<ResponseKategoriProdukType | null>>,
    next: NextFunction,
  ) {
    try {
      const body = req.body;

      const service = await KategoriProdukServices.create({
        nama: body.nama.trim(),
        ...(body.keterangan !== undefined && {
          keterangan: body.keterangan.trim(),
        }),
      });

      return ResponseResult.success<ResponseKategoriProdukType | null>(
        service,
        res,
        201,
        "Kategori produk berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdateKategoriProdukType>,
    res: Response<
      ResponseStructure<ResponseKategoriProdukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const body = req.body;

      const service = await KategoriProdukServices.update({
        id,
        req: body,
      });

      return ResponseResult.success<ResponseKategoriProdukType | null>(
        service,
        res,
        200,
        "Kategori produk berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseKategoriProdukWithMetaType | null>,
      {
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort } = res.locals.validatedQuery;

      const service = await KategoriProdukServices.findAll({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponseKategoriProdukWithMetaType | null>(
        service,
        res,
        200,
        "Data kategori produk berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND FOR CHOOSE
  static async forChoose(
    _req: Request,
    res: Response<ResponseStructure<ResponseKategoriProdukOptionType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await KategoriProdukServices.forChoose();

      return ResponseResult.success<ResponseKategoriProdukOptionType[] | null>(
        service,
        res,
        200,
        "Daftar kategori produk berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND BY ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseKategoriProdukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await KategoriProdukServices.findById(id);

      if (!service) {
        return ResponseResult.error(
          res,
          404,
          "Data kategori produk tidak ditemukan",
        );
      }

      return ResponseResult.success<ResponseKategoriProdukType | null>(
        service,
        res,
        200,
        "Data kategori produk berhasil dimuat",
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

      const service = await KategoriProdukServices.delete(id);

      if (!service) {
        return ResponseResult.error(
          res,
          404,
          "Data kategori produk tidak ditemukan",
        );
      }

      return ResponseResult.success<null>(
        null,
        res,
        200,
        "Kategori produk berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
