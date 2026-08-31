import { NextFunction, Request, Response } from "express";
import {
  ResponseStockOpnameType,
  ResponseStockOpnameWithDetailType,
  ResponseStockOpnameWithMetaType,
} from "../models/stockOpname.model";
import { RiwayatStockOpnameServices } from "../services/riwayatStockOpname.service";
import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { StockOpnameServices } from "../services/stockOpname.service";
import {
  ResponseRiwayatStockOpnameType,
  ResponseRiwayatStockOpnameWithMetaType,
} from "../models/riwayatStockOpname.model";
import { PengajuanStockOpnameServices } from "../services/pengajuanStockOpname.service";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { PaginationType } from "../models/pagination.model";
import { ResponsePengajuanStockOpnameWithMetaType } from "../models/pengajuanStockOpname.model";
import { formatRangeDate } from "../helpers/helpers";

export class PengajuanStockOpnameControllers {
  // ============================================================
  // AJUKAN
  // ============================================================

  static async ajukan(
    req: AuthRequest<
      {},
      {},
      {
        stockOpnameId: number;
        keterangan?: string;
      }
    >,

    res: Response<ResponseStructure<ResponseStockOpnameWithDetailType | null>>,

    next: NextFunction,
  ) {
    try {
      const authorId = req.data?.id;

      if (!authorId) {
        return ResponseResult.error(res, 401, "Pengguna tidak terautentikasi");
      }

      const service = await PengajuanStockOpnameServices.ajukan({
        stockOpnameId: req.body.stockOpnameId,

        authorId,

        keterangan: req.body.keterangan,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal mengajukan stock opname");
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Success pengajuan stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND PENGAJUAN
  // ============================================================

  static async findPengajuan(
    _req: Request,

    res: Response<
      ResponseStructure<ResponsePengajuanStockOpnameWithMetaType | null>,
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
      /**
       * --------------------------------------------------------
       * GET QUERY
       * --------------------------------------------------------
       */
      const { page, limit, search, sort, startDate, endDate } =
        res.locals.validatedQuery;

      // generate start date dan end date
      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({
          startDate,
          endDate,
        });

      /**
       * --------------------------------------------------------
       * CALL SERVICE
       * --------------------------------------------------------
       */
      const service = await PengajuanStockOpnameServices.findPengajuan({
        query: {
          page,
          limit,
          search,
          sort,
          startDate: startDateValidated,
          endDate: endDateValidated,
        },
      });

      /**
       * --------------------------------------------------------
       * RETURN
       * --------------------------------------------------------
       */
      return ResponseResult.success<ResponsePengajuanStockOpnameWithMetaType | null>(
        service,
        res,
        200,
        "Success get pengajuan stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // VERIFIKASI
  // ============================================================

  static async verifikasi(
    req: AuthRequest<
      {},
      {},
      {
        stockOpnameId: number;

        status:
          | STATUS_STOCK_OPNAME_TYPE.APPROVED
          | STATUS_STOCK_OPNAME_TYPE.REJECTED;

        keterangan?: string;
      }
    >,

    res: Response<ResponseStructure<ResponseStockOpnameWithDetailType | null>>,

    next: NextFunction,
  ) {
    try {
      const verifiedById = req.data?.id;

      if (!verifiedById) {
        return ResponseResult.error(res, 401, "Pengguna tidak terautentikasi");
      }

      const service = await PengajuanStockOpnameServices.verifikasi({
        stockOpnameId: req.body.stockOpnameId,

        verifiedById,

        status: req.body.status,

        keterangan: req.body.keterangan,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memverifikasi stock opname",
        );
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Success verifikasi stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // CANCEL VERIFIKASI
  // ============================================================

  static async cancelVerifikasi(
    _req: AuthRequest<
      {},
      {},
      {
        stockOpnameId: number;
      }
    >,

    res: Response<ResponseStructure<null>>,

    next: NextFunction,
  ) {
    try {
      /**
       * --------------------------------------------------------
       * GET BODY
       * --------------------------------------------------------
       */
      const { stockOpnameId } = _req.body;

      /**
       * --------------------------------------------------------
       * FIND STOCK OPNAME
       * --------------------------------------------------------
       */
      const findStockOpname =
        await StockOpnameServices.findDetail(stockOpnameId);

      if (!findStockOpname) {
        return ResponseResult.error(res, 404, "Stock opname tidak ditemukan");
      }

      /**
       * --------------------------------------------------------
       * CANCEL APPROVED
       * --------------------------------------------------------
       *
       * Jika sebelumnya APPROVED:
       *
       * - rollback stok
       * - reset hasil posting
       * - APPROVED -> PENDING
       *
       * --------------------------------------------------------
       */
      if (findStockOpname.status === STATUS_STOCK_OPNAME_TYPE.APPROVED) {
        const service = await StockOpnameServices.cancelPosted(
          stockOpnameId,
          STATUS_STOCK_OPNAME_TYPE.PENDING,
        );

        if (!service) {
          return ResponseResult.error(
            res,
            400,
            "Gagal membatalkan verifikasi stock opname",
          );
        }

        /**
         * ------------------------------------------------------
         * PUSH NOTIFIKASI PRODUK
         * ------------------------------------------------------
         */
        await NotifikasiProdukServices.pushNotifikasiRaw(
          service.details.map((item) => ({
            produkId: item.produk.id,

            /**
             * Setelah rollback,
             * stok terbaru produk perlu digunakan.
             *
             * Catatan:
             * Response detail saat ini belum memiliki
             * stok produk.
             *
             * Maka bagian ini membutuhkan stok terbaru
             * dari response cancelPosted atau query ulang.
             */
            stokCurrent: item.stokSistem,

            stokMinimum: 0,
          })),
        );
      }

      /**
       * --------------------------------------------------------
       * CANCEL REJECTED
       * --------------------------------------------------------
       *
       * REJECTED -> PENDING
       *
       * Tidak ada rollback stok karena
       * stock opname belum pernah diposting.
       *
       * --------------------------------------------------------
       */
      if (findStockOpname.status === STATUS_STOCK_OPNAME_TYPE.REJECTED) {
        const service = await StockOpnameServices.updateStatus({
          id: stockOpnameId,

          status: STATUS_STOCK_OPNAME_TYPE.PENDING,

          alasanReject: null,

          verifiedById: null,
        });

        if (!service) {
          return ResponseResult.error(
            res,
            400,
            "Gagal membatalkan penolakan stock opname",
          );
        }
      }

      /**
       * --------------------------------------------------------
       * VALIDASI STATUS
       * --------------------------------------------------------
       */
      if (
        findStockOpname.status !== STATUS_STOCK_OPNAME_TYPE.APPROVED &&
        findStockOpname.status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Status stock opname tidak dapat dibatalkan",
        );
      }

      /**
       * --------------------------------------------------------
       * HAPUS RIWAYAT VERIFIKASI TERAKHIR
       * --------------------------------------------------------
       */
      const deleteLastRiwayat =
        await PengajuanStockOpnameServices.deleteLastRiwayat({
          stockOpnameId,
        });

      if (!deleteLastRiwayat) {
        return ResponseResult.error(res, 400, "Data riwayat tidak ditemukan");
      }

      /**
       * --------------------------------------------------------
       * RETURN
       * --------------------------------------------------------
       */
      return ResponseResult.successNoContent(
        res,
        "Success cancel verifikasi stock opname",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND ALL RIWAYAT
  // ============================================================

  static async findAllRiwayat(
    _req: Request,

    res: Response<
      ResponseStructure<ResponseRiwayatStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          stockOpnameId: number;
        };
      }
    >,

    next: NextFunction,
  ) {
    try {
      /**
       * --------------------------------------------------------
       * GET QUERY
       * --------------------------------------------------------
       */
      const { stockOpnameId, limit, page, search, sort } =
        res.locals.validatedQuery;

      /**
       * --------------------------------------------------------
       * CALL SERVICE
       * --------------------------------------------------------
       */
      const service = await PengajuanStockOpnameServices.findAllRiwayat({
        stockOpnameId,

        query: {
          limit,
          page,
          search,
          sort,
        },
      });

      /**
       * --------------------------------------------------------
       * RETURN
       * --------------------------------------------------------
       */
      return ResponseResult.success<ResponseRiwayatStockOpnameWithMetaType | null>(
        service,
        res,
        200,
        "Success get riwayat pengajuan stock opname",
      );
    } catch (error) {
      next(error);
    }
  }
}
