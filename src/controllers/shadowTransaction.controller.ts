import { NextFunction, Request, Response } from "express";
import {
  RequestCreateShadowCutTransactionType,
  ResponseCustomShadowTransactionType,
} from "../models/shadowTransaction.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ShadowTransactionServices } from "../services/shadowTransaction.service";
import {
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
} from "../models/transaction.model";
import { PaginationType } from "../models/pagination.model";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { formatRangeDate } from "../helpers/date";
import { TransactionServices } from "../services/transaction.service";
import { PelangganServices } from "../services/pelanggan.service";
import { PeriodeShadowServices } from "../services/periodeShadow.service";
import { ResponsePelangganWithRiwayatAndMetaType } from "../models/pelanggan.model";

export class ShadowTransactionControllers {
  // POTONG SELURUH TRANSAKSI
  static async cutAll(
    req: Request<{}, {}, RequestCreateShadowCutTransactionType>,
    res: Response<
      ResponseStructure<ResponseCustomShadowTransactionType | null>
    >,
    next: NextFunction,
  ) {
    try {
      const { shadowFeatureId, customOmzet, periode } = req.body;

      const service = await ShadowTransactionServices.cutAll({
        shadowFeatureId,
        customOmzet,
        periode,
      });

      if (service) {
        await PeriodeShadowServices.updateLastGenerate({
          tahun: periode,
        });
      }

      return ResponseResult.success<ResponseCustomShadowTransactionType | null>(
        service,
        res,
        201,
        "Transaksi bayangan berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // RIWAYAT TRANSAKSI
  static async findRiwayatTransaksi(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransactionType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
          statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
          statusTransaction?: Lowercase<
            Exclude<TRANSACTION_STATUS_TYPE, "CART">
          >;
        };
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowFeatureId } = res.locals.validatedParams;

      const {
        startDate,
        endDate,
        metodePembayaran,
        limit,
        page,
        search,
        sort,
      } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const service =
        await ShadowTransactionServices.findRiwayatShadowTransaction({
          shadowFeatureId,
          startDate: startDateTime,
          endDate: endDateTime,
          limit,
          page,
          search,
          sort,
          metodePembayaran:
            metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
        });

      return ResponseResult.success<ResponseRiwayatTransactionType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // RIWAYAT TRANSAKSI BERDASARKAN PELANGGAN
  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransaksiPelangganType | null>,
      {
        validatedParams: {
          pelangganId: number;
          shadowId: number;
        };
        validatedQuery: PaginationType & {
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { pelangganId, shadowId } = res.locals.validatedParams;

      const { limit, page, search, sort, metodePembayaran } =
        res.locals.validatedQuery;

      const checkTransaction =
        await TransactionServices.checkExistingByPelangganId({
          pelangganId,
        });

      if (!checkTransaction) {
        const pelanggan = await PelangganServices.findById(pelangganId);

        if (!pelanggan) {
          return ResponseResult.error(
            res,
            400,
            "Data pelanggan tidak ditemukan",
          );
        }

        return ResponseResult.success<ResponseRiwayatTransaksiPelangganType>(
          { data: { pelanggan } },
          res,
          200,
          "Riwayat transaksi tidak ditemukan",
        );
      }

      const service = await ShadowTransactionServices.findAllShadowByPelanggan({
        shadowId,
        pelangganId,
        query: {
          limit,
          page,
          search,
          sort,
          metodePembayaran:
            metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal memuat riwayat transaksi");
      }

      return ResponseResult.success<ResponseRiwayatTransaksiPelangganType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // SELURUH PELANGGAN DENGAN RIWAYAT TRANSAKSI
  static async findAllWithRiwayat(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePelangganWithRiwayatAndMetaType | null>,
      {
        validatedParams: { id: number };
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowFeatureId } = res.locals.validatedParams;

      const { limit, page, search, sort } = res.locals.validatedQuery;

      const service = await ShadowTransactionServices.findAllWithRiwayat({
        shadowFeatureId,
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponsePelangganWithRiwayatAndMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
