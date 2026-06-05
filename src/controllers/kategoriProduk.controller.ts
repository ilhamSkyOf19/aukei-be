import { NextFunction, Request, Response } from "express";
import {
  CreateKategoriProdukType,
  KategoriProdukResponseType,
  ResponseKategoriProdukChooseType,
  ResponseKategoriProdukWithMetaType,
  UpdateKategoriProdukType,
} from "../models/kategoriProduk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { KategoriProdukServices } from "../services/ketegoriProduk.service";
import { PaginationType } from "../models/pagination.model";

export class KategoriProdukController {
  static async create(
    req: Request<{}, {}, CreateKategoriProdukType>,
    res: Response<ResponseStructure<KategoriProdukResponseType | null>>,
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

      return ResponseResult.success<KategoriProdukResponseType | null>(
        service,
        res,
        201,
        "success create kategori produk",
      );
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request<{}, {}, UpdateKategoriProdukType>,
    res: Response<
      ResponseStructure<KategoriProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      //   get body request
      const body = req.body;

      const service = await KategoriProdukServices.update({
        id,
        req: body,
      });

      return ResponseResult.success<KategoriProdukResponseType | null>(
        service,
        res,
        200,
        "success update kategori produk",
      );
    } catch (error) {
      next(error);
    }
  }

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
      // get query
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
        "success get kategori produk",
      );
    } catch (error) {
      next(error);
    }
  }

  // find for choose
  static async forChoose(
    _req: Request,
    res: Response<ResponseStructure<ResponseKategoriProdukChooseType[] | null>>,
    next: NextFunction,
  ) {
    try {
      // call service
      const service = await KategoriProdukServices.forChoose();

      return ResponseResult.success<ResponseKategoriProdukChooseType[] | null>(
        service,
        res,
        200,
        "success get kategori produk",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findById(
    req: Request,
    res: Response<
      ResponseStructure<KategoriProdukResponseType | null>,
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
          "kategori produk tidak ditemukan",
        );
      }

      return ResponseResult.success<KategoriProdukResponseType | null>(
        service,
        res,
        200,
        "success get kategori produk",
      );
    } catch (error) {
      next(error);
    }
  }

  static async delete(
    req: Request,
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
          "kategori produk tidak ditemukan",
        );
      }

      return ResponseResult.success<null>(
        null,
        res,
        200,
        "success delete kategori produk",
      );
    } catch (error) {
      next(error);
    }
  }
}
