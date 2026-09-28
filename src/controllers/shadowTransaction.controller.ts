import { Request, Response, NextFunction } from "express";

import {
  CreateShadowTransactionType,
  ResponseCreateShadowTransactionType,
} from "../models/shadowTransaction.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ShadowTransactionServices } from "../services/shadowTransaction.service";
import {
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseTransactionType,
} from "../models/transaction.model";
import { PaginationType } from "../models/pagination.model";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { formatRangeDate } from "../helpers/helpers";
import { TransactionServices } from "../services/transaction.service";
import { PelangganServices } from "../services/pelanggan.service";

export class ShadowTransactionControllers {
  static async create(
    req: Request<{}, {}, CreateShadowTransactionType>,
    res: Response<
      ResponseStructure<ResponseCreateShadowTransactionType | null>
    >,
    next: NextFunction,
  ) {
    try {
      const { shadowFeatureId, startDate, endDate } = req.body;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const service = await ShadowTransactionServices.create({
        shadowFeatureId,
        startDate: startDateTime,
        endDate: endDateTime,
      });

      return ResponseResult.success<ResponseCreateShadowTransactionType | null>(
        service,
        res,
        201,
        "success create shadow transactions",
      );
    } catch (error) {
      next(error);
    }
  }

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
      // get query
      const {
        startDate,
        endDate,
        metodePembayaran,
        limit,
        page,
        search,
        sort,
      } = res.locals.validatedQuery;

      // get params
      const { id: shadowFeatureId } = res.locals.validatedParams;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      // call service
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

      // response
      return ResponseResult.success<ResponseRiwayatTransactionType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find by transaction id dan shadow id
  static async findShadowTransactionByTransactionId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionType | null>,
      { validatedParams: { transactionId: number; shadowId: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { shadowId, transactionId } = res.locals.validatedParams;

      // call service
      const service =
        await ShadowTransactionServices.findShadowTransactionByTransactionId({
          shadowId,
          transactionId,
        });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      // response
      return ResponseResult.success<ResponseTransactionType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransaksiPelangganType | null>,
      {
        validatedParams: { pelangganId: number; shadowId: number };
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const {
        limit,
        page,
        search,
        sort,
        startDate,
        endDate,
        metodePembayaran,
      } = res.locals.validatedQuery;

      // get id
      const { pelangganId, shadowId } = res.locals.validatedParams;

      // check existing transaction by pelanggan id
      const checkTransaction =
        await TransactionServices.checkExistingByPelangganId({ pelangganId });

      if (!checkTransaction) {
        const pelanggan = await PelangganServices.findById(pelangganId);

        // check pelanggan
        if (!pelanggan)
          return ResponseResult.error(res, 400, "pelanggan tidak ditemukan");

        return ResponseResult.success<ResponseRiwayatTransaksiPelangganType>(
          { data: { pelanggan } },
          res,
          200,
          "transaksi tidak ditemukan",
        );
      }

      // start date time
      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      // call service
      const service = await ShadowTransactionServices.findAllShadowByPelanggan({
        shadowId,
        pelangganId,
        query: {
          limit,
          page,
          search,
          sort,
          startDate: startDateTime,
          endDate: endDateTime,
          metodePembayaran:
            metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
        },
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseRiwayatTransaksiPelangganType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
