import { NextFunction, Request, Response } from "express";

import {
  CreateStockOpnameForRequestType,
  ResponseStockOpnameType,
  ResponseStockOpnameWithDetailType,
  ResponseStockOpnameWithMetaType,
  UpdateStockOpnameForRequestType,
} from "../models/stockOpname.model";

import { ResponseResult, ResponseStructure } from "../types/response.type";

import { StockOpnameServices } from "../services/stockOpname.service";

import { PaginationType } from "../models/pagination.model";

import { AuthRequest } from "../types/request.type";

import { formatRangeDate } from "../helpers/helpers";
import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";

// ============================================================
// STOCK OPNAME CONTROLLERS
// ============================================================

export class StockOpnameControllers {
  // ============================================================
  // CREATE
  // ============================================================

  static async create(
    req: AuthRequest<{}, {}, CreateStockOpnameForRequestType>,
    res: Response<ResponseStructure<ResponseStockOpnameType | null>>,
    next: NextFunction,
  ) {
    try {
      const { tanggalOpname, keterangan } = req.body;

      const { id } = req.data!;

      // --------------------------------------------------------
      // AMBIL NOMOR REFERENSI TERAKHIR HARI INI
      // --------------------------------------------------------

      const getLastNumber =
        await StockOpnameServices.findLastTodayStockOpname();

      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // --------------------------------------------------------
      // CREATE STOCK OPNAME
      // --------------------------------------------------------

      const service = await StockOpnameServices.create({
        adminOpnameId: id,

        tanggalOpname,

        keterangan,

        kodeReferensi,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat stok opname");
      }

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create stok opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // UPDATE
  // ============================================================

  static async update(
    req: Request<{}, {}, UpdateStockOpnameForRequestType>,

    res: Response<
      ResponseStructure<ResponseStockOpnameType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,

    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const status = await StockOpnameServices.getStatusById(id);

      if (!status) {
        return ResponseResult.error(res, 404, "Stock opname tidak ditemukan");
      }

      if (
        status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Stock opname tidak dapat diubah pada status ini",
        );
      }

      const service = await StockOpnameServices.update({
        id,

        req: req.body,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update stock opname",
      );
    } catch (error) {
      next(error);
    }
  }
  // ============================================================
  // FIND ALL
  // ============================================================

  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({
          endDate,
          startDate,
        });

      const service = await StockOpnameServices.findAll({
        limit,
        page,
        search,
        sort,

        endDate: endDateValidated,
        startDate: startDateValidated,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all stok opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND ALL WITH AUTHOR
  // ============================================================

  static async findAllWithAuthor(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({
          endDate,
          startDate,
        });

      const service = await StockOpnameServices.findAllWithAuthor({
        limit,
        page,
        search,
        sort,

        endDate: endDateValidated,
        startDate: startDateValidated,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all stok opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND ALL BY AUTHOR
  // ============================================================

  static async findAllByAuthor(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const id = req.data?.id;

      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({
          startDate,
          endDate,
        });

      const service = await StockOpnameServices.findAllByAuthor({
        authorId: id!,

        query: {
          limit,
          page,
          search,
          sort,

          endDate: endDateValidated,
          startDate: startDateValidated,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all stok opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // DELETE STOCK OPNAME
  // ============================================================

  static async delete(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      // --------------------------------------------------------
      // FIND STOCK OPNAME
      // --------------------------------------------------------

      const findStockOpname = await StockOpnameServices.findDetail(id);

      if (!findStockOpname) {
        return ResponseResult.error(res, 404, "Stock opname tidak ditemukan");
      }

      // --------------------------------------------------------
      // STATUS VALIDATION
      // --------------------------------------------------------
      //
      // Stock opname yang sudah APPROVED
      // tidak boleh dihapus.
      //
      // PENDING juga sebaiknya tidak boleh dihapus
      // karena sedang menunggu verifikasi owner.
      //
      // --------------------------------------------------------

      if (
        findStockOpname.status === STATUS_STOCK_OPNAME_TYPE.APPROVED ||
        findStockOpname.status === STATUS_STOCK_OPNAME_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menghapus stock opname pada status ini",
        );
      }

      // --------------------------------------------------------
      // DELETE
      // --------------------------------------------------------

      const service = await StockOpnameServices.delete(id);

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus stock opname");
      }

      return ResponseResult.successNoContent(
        res,
        "Success delete stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // POSTED
  // ============================================================

  static async posted(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const verifiedById = req.data?.id;

      if (!verifiedById) {
        return ResponseResult.error(res, 401, "Pengguna tidak terautentikasi");
      }

      /**
       * --------------------------------------------------------
       * POSTED STOCK OPNAME
       * --------------------------------------------------------
       *
       * Proses ini akan:
       *
       * - Menghitung penyesuaian berdasarkan selisih
       * - Menambah stok jika selisih positif
       * - Mengurangi stok jika selisih negatif
       * - Menghitung kerugian jika diperlukan
       * - Mengubah status menjadi APPROVED
       *
       * --------------------------------------------------------
       */
      const posted = await StockOpnameServices.posted({
        stockOpnameId: id,

        verifiedById,
      });

      if (!posted) {
        return ResponseResult.error(res, 400, "Gagal posted stock opname");
      }

      return ResponseResult.success<ResponseStockOpnameWithDetailType | null>(
        posted,
        res,
        200,
        "Success posted stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // CANCEL POSTED
  // ============================================================

  static async cancelPosted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      /**
       * --------------------------------------------------------
       * CANCEL POSTED OLEH OWNER
       * --------------------------------------------------------
       *
       * Stock opname yang sudah APPROVED
       * akan di-rollback.
       *
       * Penyesuaian stok dikembalikan berdasarkan:
       *
       * selisih > 0
       * rollback dengan decrement stok
       *
       * selisih < 0
       * rollback dengan increment stok
       *
       * Setelah rollback:
       *
       * APPROVED -> DRAFT
       *
       * --------------------------------------------------------
       */
      const service = await StockOpnameServices.cancelPosted(id);

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal cancel posted stock opname",
        );
      }

      return ResponseResult.success<ResponseStockOpnameWithDetailType | null>(
        service,
        res,
        200,
        "Success cancel posted stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND DETAIL
  // ============================================================

  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithDetailType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      // --------------------------------------------------------
      // FIND DETAIL
      // --------------------------------------------------------

      const service = await StockOpnameServices.findDetail(id);

      // --------------------------------------------------------
      // NOT FOUND
      // --------------------------------------------------------

      if (!service) {
        return ResponseResult.error(res, 404, "Stock opname tidak ditemukan");
      }

      // --------------------------------------------------------
      // SUCCESS
      // --------------------------------------------------------

      return ResponseResult.success<ResponseStockOpnameWithDetailType | null>(
        service,
        res,
        200,
        "Success get detail stock opname",
      );
    } catch (error) {
      next(error);
    }
  }
}
