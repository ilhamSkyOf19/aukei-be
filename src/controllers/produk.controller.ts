import { NextFunction, Request, Response } from "express";
import {
  CreateProdukType,
  ProdukResponseType,
  ResponseProdukWithMetaType,
  UpdateProdukType,
} from "../models/produk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ProdukServices } from "../services/produk.service";
import { PaginationType } from "../models/pagination.model";

export class ProdukControllers {
  static async create(
    req: Request<{}, {}, CreateProdukType>,
    res: Response<ResponseStructure<ProdukResponseType | null>>,
    next: NextFunction,
  ) {
    try {
      const {
        hargaBeli,
        hargaJual,
        isiPerBox,
        kategoriId,
        kode,
        nama,
        stok,
        stokMinimum,
      } = req.body;

      const service = await ProdukServices.create({
        kategoriId: kategoriId,
        nama: nama.trim(),
        kode: kode.trim(),
        hargaBeli: hargaBeli,
        hargaJual: hargaJual,
        stok: stok,
        isiPerBox: isiPerBox,
        stokMinimum: stokMinimum,
      });

      return ResponseResult.success(service, res, 201, "success create produk");
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request<{}, {}, UpdateProdukType>,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.update(id, req.body);

      return ResponseResult.success(service, res, 200, "success update produk");
    } catch (error) {
      next(error);
    }
  }

  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukWithMetaType>,
      {
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { page, limit, search, sort } = res.locals.validatedQuery;

      const service = await ProdukServices.findAll({
        page,
        limit,
        search,
        sort,
      });

      return ResponseResult.success<ResponseProdukWithMetaType>(service, res);
    } catch (error) {
      next(error);
    }
  }

  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.findById(id);

      if (!service)
        return ResponseResult.error(res, 404, "produk tidak ditemukan");

      return ResponseResult.success(service, res, 200, "success get produk");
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

      const service = await ProdukServices.delete(id);

      if (!service)
        return ResponseResult.error(res, 404, "produk tidak ditemukan");

      return ResponseResult.success(null, res, 200, "success delete produk");
    } catch (error) {
      next(error);
    }
  }
}
