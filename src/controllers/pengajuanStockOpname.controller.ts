import { NextFunction, Request, Response } from "express";
import {
  ResponseStockOpnameWithDetailType,
  ResponseStockOpnameWithMetaType,
} from "../models/stockOpname.model";
import { RiwayatStockOpnameServices } from "../services/riwayatStockOpname.service";
import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { StockOpnameServices } from "../services/stockOpname.service";
import { ResponseRiwayatStockOpnameWithMetaType } from "../models/riwayatStockOpname.model";
import { PengajuanStockOpnameServices } from "../services/pengajuanStockOpname.service";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { PaginationType } from "../models/pagination.model";
import { ResponsePengajuanStockOpnameWithMetaType } from "../models/pengajuanStockOpname.model";
import { formatRangeDate } from "../helpers/date";

export class PengajuanStockOpnameControllers {
  // Ajukan stock opname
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
        "Pengajuan stock opname berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil daftar pengajuan stock opname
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
      const { page, limit, search, sort, startDate, endDate } =
        res.locals.validatedQuery;

      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({
          startDate,
          endDate,
        });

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

      return ResponseResult.success<ResponsePengajuanStockOpnameWithMetaType | null>(
        service,
        res,
        200,
        "Data pengajuan stock opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Verifikasi pengajuan stock opname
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
        "Stock opname berhasil diverifikasi",
      );
    } catch (error) {
      next(error);
    }
  }

  // Batalkan verifikasi stock opname
  static async cancelVerifikasi(
    req: AuthRequest<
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
      const { stockOpnameId } = req.body;

      const findStockOpname =
        await StockOpnameServices.findDetail(stockOpnameId);

      if (!findStockOpname) {
        return ResponseResult.error(
          res,
          404,
          "Data stock opname tidak ditemukan",
        );
      }

      // Batalkan posting jika status sebelumnya disetujui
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

        // Kirim notifikasi perubahan stok produk
        await NotifikasiProdukServices.pushNotifikasiRaw(
          service.details.map((item) => ({
            produkId: item.produkId,
            stokCurrent: item.stokSistem,
            stokMinimum: item.stokMinimum,
          })),
        );
      }

      // Batalkan penolakan jika status sebelumnya ditolak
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

      // Validasi status yang dapat dibatalkan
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

      // Hapus riwayat verifikasi terakhir
      const deleteLastRiwayat =
        await PengajuanStockOpnameServices.deleteLastRiwayat({
          stockOpnameId,
        });

      if (!deleteLastRiwayat) {
        return ResponseResult.error(
          res,
          400,
          "Riwayat verifikasi tidak ditemukan",
        );
      }

      return ResponseResult.successNoContent(
        res,
        "Verifikasi stock opname berhasil dibatalkan",
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil seluruh riwayat stock opname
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
      const { stockOpnameId, limit, page, search, sort } =
        res.locals.validatedQuery;

      const service = await PengajuanStockOpnameServices.findAllRiwayat({
        stockOpnameId,
        query: {
          limit,
          page,
          search,
          sort,
        },
      });

      return ResponseResult.success<ResponseRiwayatStockOpnameWithMetaType | null>(
        service,
        res,
        200,
        "Data riwayat pengajuan stock opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }
}
