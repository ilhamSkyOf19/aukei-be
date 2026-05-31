import { NextFunction, Request, Response } from "express";
import {
  CreateBarangMasukForRequestType,
  ResponseBarangMasukWithDetailType,
  ResponseBarangMasukType,
  ResponseBarangMasukWithMetaType,
  UpdateBarangMasukForRequestType,
} from "../models/barangMasuk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { PaginationType } from "../models/pagination.model";
import { CreateBarangMasukDetailType } from "../models/barangMasukDetail.model";
import { ProdukServices } from "../services/produk.service";

export class BarangMasukControllers {
  // create
  static async create(
    req: Request<{}, {}, CreateBarangMasukForRequestType>,
    res: Response<ResponseStructure<ResponseBarangMasukType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { tanggalMasuk, keterangan } = req.body;

      // find
      const getLastNumber =
        await BarangMasukServices.findLastTodayBarangMasuk();

      // generate kode referensi
      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create barang masuk
      const service = await BarangMasukServices.create({
        keterangan,
        tanggalMasuk,
        kodeReferensi,
      });

      //   check service
      if (!service)
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, UpdateBarangMasukForRequestType>,
    res: Response<
      ResponseStructure<ResponseBarangMasukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // get body
      const { tanggalMasuk, keterangan } = req.body;

      // create barang masuk
      const service = await BarangMasukServices.update({
        id,
        req: {
          tanggalMasuk,
          keterangan,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update data barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // call service
      const service = await BarangMasukServices.findAll({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // find detail
  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // call service
      const service = await BarangMasukServices.findDetail(id);

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get detail barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }
}
