import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PaginationType } from "../models/pagination.model";
import {
  CreateBarangKeluarForRequestType,
  ResponseBarangKeluarType,
  ResponseBarangKeluarWithDetailType,
  ResponseBarangKeluarWithMetaType,
  UpdateBarangKeluarForRequestType,
} from "../models/barangKeluar.model";
import { BarangKeluarServices } from "../services/barangKeluar.service";

export class BarangKeluarControllers {
  // create
  static async create(
    req: Request<{}, {}, CreateBarangKeluarForRequestType>,
    res: Response<ResponseStructure<ResponseBarangKeluarType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;

      // find
      const getLastNumber =
        await BarangKeluarServices.findLastTodayBarangKeluar();

      // generate kode referensi
      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create barang masuk
      const service = await BarangKeluarServices.create({
        jenisKeluarId,
        keterangan,
        tanggalKeluar,
        kodeReferensi,
      });

      //   check service
      if (!service)
        return ResponseResult.error(res, 400, "Gagal membuat barang keluar");

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, UpdateBarangKeluarForRequestType>,
    res: Response<
      ResponseStructure<ResponseBarangKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // get body
      const { tanggalKeluar, keterangan } = req.body;

      // create barang masuk
      const service = await BarangKeluarServices.update({
        id,
        req: {
          tanggalKeluar,
          keterangan,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update data barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // call service
      const service = await BarangKeluarServices.findAll({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // find detail
  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // call service
      const service = await BarangKeluarServices.findDetail(id);

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get detail barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }
}
