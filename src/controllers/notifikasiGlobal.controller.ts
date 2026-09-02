import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ResponseNotifikasiGlobalType } from "../models/notifikasiGlobal.model";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { NotifikasiTempoServices } from "../services/notifikasiTempo.service";
import { ResponseNotifikasiProdukWithMetaType } from "../models/notifikasiProduk.model";
import { PaginationType } from "../models/pagination.model";
import { INotifikasiTempoWithMetaType } from "../models/notifikasiTempo.model";
import { AuthRequest } from "../types/request.type";
import { ResponseNotifikasiPengajuanBarangWithMetaType } from "../models/notifikasiPengajuanBarang.model";
import { NotifikasiPengajuanBarangServices } from "../services/notifikasiPengajuanBarang.service";
import { RiwayatPengajuanReturnServices } from "../services/riwayatPengajuanReturn.service";
import { ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType } from "../models/riwayatPengajuanReturn.model";
import { RiwayatStockOpnameServices } from "../services/riwayatStockOpname.service";

export class NotifikasiGlobalControllers {
  // find all
  static async findAll(
    req: AuthRequest,
    res: Response<ResponseStructure<ResponseNotifikasiGlobalType | null>>,
    next: NextFunction,
  ) {
    try {
      // get role
      const role = req.data?.role;

      let data: ResponseNotifikasiGlobalType | null = null;

      // call notifikasi produk
      const notifikasi = await NotifikasiProdukServices.findAll({ limit: 4 });

      // call notifikasi overdue
      const notifikasiOverdue = await NotifikasiTempoServices.findAll({
        limit: 4,
      });

      //  call notifikasi pengajuan barang
      const notifikasiPengajuanBarang =
        await NotifikasiPengajuanBarangServices.findAll({
          role: role!,
          query: { limit: 4 },
        });

      // call notifikasi pengajuan retur barang
      const notifikasiPengajuanReturBarang =
        await RiwayatPengajuanReturnServices.findAllForHighlight({
          role: role!,
          limit: 4,
        });

      // call notifikasi pengajuan stock opname
      const notifikasiPengajuanStockOpname =
        await RiwayatStockOpnameServices.findAllForHighlight({
          role: role!,
          limit: 4,
        });

      // check length
      if (
        (notifikasi && notifikasi.data.length > 0) ||
        (notifikasiOverdue && notifikasiOverdue.data.length > 0) ||
        (notifikasiPengajuanBarang &&
          notifikasiPengajuanBarang.data.length > 0) ||
        (notifikasiPengajuanReturBarang &&
          notifikasiPengajuanReturBarang.length > 0) ||
        (notifikasiPengajuanStockOpname &&
          notifikasiPengajuanStockOpname.length > 0)
      ) {
        // push notifikasi produk
        data = {
          notifikasiProduk: notifikasi?.data ?? [],
          notifikasiTempoOverdue: notifikasiOverdue?.data ?? [],
          notifikasiPengajuanBarang: notifikasiPengajuanBarang?.data ?? [],
          notifikasiPengajuanReturBarang: notifikasiPengajuanReturBarang ?? [],
          notifikasiPengajuanStockOpname: notifikasiPengajuanStockOpname ?? [],
        };
      }

      return ResponseResult.success<ResponseNotifikasiGlobalType | null>(
        data,
        res,
        200,
        "success find all notifikasi global",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all notifikasi produk
  static async findAllNotifikasiProduk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseNotifikasiProdukWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const query = res.locals.validatedQuery;

      // call service
      const service = await NotifikasiProdukServices.findAll(query);

      // return
      return ResponseResult.success<ResponseNotifikasiProdukWithMetaType | null>(
        service,
        res,
        200,
        "success find all notifikasi produk",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all notifikasi tempo
  static async findAllNotifikasiTempo(
    _req: Request,
    res: Response<
      ResponseStructure<INotifikasiTempoWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const query = res.locals.validatedQuery;

      // call service
      const service = await NotifikasiTempoServices.findAll(query);

      // return
      return ResponseResult.success<INotifikasiTempoWithMetaType | null>(
        service,
        res,
        200,
        "success find all notifikasi tempo",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findAllNotifikasiPengajuanBarang(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseNotifikasiPengajuanBarangWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // get role
      const role = req.data?.role;

      // call service
      const service = await NotifikasiPengajuanBarangServices.findAll({
        query: { limit, page, search, sort },
        role: role!,
      });

      // return
      return ResponseResult.success<ResponseNotifikasiPengajuanBarangWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  //  find all riwayat pengajuan return
  static async findAllNotifikasiReturn(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // get role
      const role = req.data?.role;

      // call service
      const service = await RiwayatPengajuanReturnServices.findAllForNotifikasi(
        {
          query: { limit, page, search, sort },
          role: role!,
        },
      );

      // return
      return ResponseResult.success<ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
