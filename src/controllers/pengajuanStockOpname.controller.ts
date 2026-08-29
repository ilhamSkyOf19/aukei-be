import { NextFunction, Request, Response } from "express";
import { ResponseStockOpnameType } from "../models/stockOpname.model";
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

export class PengajuanStockOpnameControllers {
  // ============================================================
  // PENGAJUAN
  // ============================================================

  static async pengajuan(
    req: AuthRequest<
      {},
      {},
      {
        stockOpnameId: number;

        keterangan?: string;
      }
    >,

    res: Response<ResponseStructure<ResponseStockOpnameType | null>>,

    next: NextFunction,
  ) {
    try {
      /**
       * --------------------------------------------------------
       * BODY
       * --------------------------------------------------------
       */
      const { stockOpnameId, keterangan } = req.body;

      /**
       * --------------------------------------------------------
       * AUTHOR
       * --------------------------------------------------------
       */
      const authorId = req.data?.id;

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
       * VALIDASI STATUS
       * --------------------------------------------------------
       *
       * Hanya DRAFT atau REJECTED yang dapat diajukan kembali.
       * --------------------------------------------------------
       */
      if (
        findStockOpname.status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        findStockOpname.status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Stock opname tidak dapat diajukan pada status ini",
          ["stock_opname_status_tidak_valid"],
        );
      }

      /**
       * --------------------------------------------------------
       * VALIDASI DETAIL
       * --------------------------------------------------------
       */
      if (!findStockOpname.details.length) {
        return ResponseResult.error(
          res,
          400,
          "Mohon untuk melengkapi detail produk sebelum mengajukan stock opname",
          ["empty_stock_opname_detail"],
        );
      }

      /**
       * --------------------------------------------------------
       * VALIDASI STOK FISIK
       * --------------------------------------------------------
       *
       * Semua detail harus sudah dilakukan opname.
       * --------------------------------------------------------
       */
      const belumDiOpname = findStockOpname.details.some(
        (item) => item.stokFisik === null,
      );

      if (belumDiOpname) {
        return ResponseResult.error(
          res,
          400,
          "Masih terdapat produk yang belum dilakukan perhitungan stok fisik",
          ["stok_fisik_belum_lengkap"],
        );
      }

      /**
       * --------------------------------------------------------
       * UPDATE STATUS -> PENDING
       * --------------------------------------------------------
       */
      const resultUpdate = await StockOpnameServices.updateStatus({
        id: stockOpnameId,

        status: STATUS_STOCK_OPNAME_TYPE.PENDING,
      });

      if (!resultUpdate) {
        return ResponseResult.error(res, 400, "Gagal mengajukan stock opname");
      }

      /**
       * --------------------------------------------------------
       * GENERATE KETERANGAN
       * --------------------------------------------------------
       */
      const finalKeterangan =
        keterangan ?? "Mengajukan stock opname, harap lakukan verifikasi";

      /**
       * --------------------------------------------------------
       * CREATE RIWAYAT
       * --------------------------------------------------------
       */
      await RiwayatStockOpnameServices.create({
        stockOpnameId,

        authorId: authorId!,

        status: STATUS_STOCK_OPNAME_TYPE.PENDING,

        keterangan: finalKeterangan,
      });

      /**
       * --------------------------------------------------------
       * RESPONSE
       * --------------------------------------------------------
       */
      return ResponseResult.success(
        resultUpdate,
        res,
        200,
        "Success mengajukan stock opname",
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

        status: Extract<STATUS_STOCK_OPNAME_TYPE, "APPROVED" | "REJECTED">;

        keterangan?: string;
      }
    >,

    res: Response<ResponseStructure<ResponseRiwayatStockOpnameType | null>>,

    next: NextFunction,
  ) {
    try {
      /**
       * --------------------------------------------------------
       * GET BODY
       * --------------------------------------------------------
       */
      const { stockOpnameId, status, keterangan } = req.body;

      /**
       * --------------------------------------------------------
       * GET AUTHOR
       * --------------------------------------------------------
       */
      const { id: authorId, nama } = req.data as {
        id: number;
        nama: string;
      };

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
       * VALIDASI STATUS
       * --------------------------------------------------------
       *
       * Hanya stock opname dengan status PENDING
       * yang dapat diverifikasi.
       *
       * --------------------------------------------------------
       */
      if (findStockOpname.status !== STATUS_STOCK_OPNAME_TYPE.PENDING) {
        return ResponseResult.error(
          res,
          400,
          "Stock opname tidak dapat diverifikasi pada status saat ini",
        );
      }

      /**
       * --------------------------------------------------------
       * REJECTED
       * --------------------------------------------------------
       */
      if (status === STATUS_STOCK_OPNAME_TYPE.REJECTED) {
        const updateStockOpname = await StockOpnameServices.updateStatus({
          id: stockOpnameId,

          status: STATUS_STOCK_OPNAME_TYPE.REJECTED,

          alasanReject: keterangan ?? null,

          verifiedById: authorId,
        });

        if (!updateStockOpname) {
          return ResponseResult.error(
            res,
            400,
            "Gagal menolak pengajuan stock opname",
          );
        }
      }

      /**
       * --------------------------------------------------------
       * APPROVED
       * --------------------------------------------------------
       *
       * APPROVED akan melakukan:
       *
       * 1. Penyesuaian stok produk
       * 2. Update status APPROVED
       * 3. Menghitung kerugian jika stok berkurang
       *
       * --------------------------------------------------------
       */
      if (status === STATUS_STOCK_OPNAME_TYPE.APPROVED) {
        const posted = await StockOpnameServices.posted({
          stockOpnameId,

          verifiedById: authorId,
        });

        if (!posted) {
          return ResponseResult.error(
            res,
            400,
            "Gagal memposting stock opname",
          );
        }
      }

      /**
       * --------------------------------------------------------
       * GENERATE KETERANGAN
       * --------------------------------------------------------
       */
      const finalKeterangan =
        status === STATUS_STOCK_OPNAME_TYPE.REJECTED
          ? (keterangan ?? "")
          : `${nama} menyetujui pengajuan stock opname`;

      /**
       * --------------------------------------------------------
       * CREATE RIWAYAT
       * --------------------------------------------------------
       */
      const service = await PengajuanStockOpnameServices.createRiwayat({
        stockOpnameId,

        authorId,

        keterangan: finalKeterangan,

        status,
      });

      /**
       * --------------------------------------------------------
       * RETURN
       * --------------------------------------------------------
       */
      return ResponseResult.success<ResponseRiwayatStockOpnameType | null>(
        service,
        res,
        200,
        "Success verifikasi pengajuan stock opname",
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

  static async findAll(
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
      const service = await PengajuanStockOpnameServices.findAll({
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
