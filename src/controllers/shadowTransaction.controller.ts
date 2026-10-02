import { Request, Response, NextFunction } from "express";

import {
  CreateShadowTransactionType,
  CreateShadowCutTransactionType,
  CustomShadowTransactionResponseType,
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
import { PeriodeShadowServices } from "../services/periodeShadow.service";
import { ResponsePelangganWithRiwayatAndMetaType } from "../models/pelanggan.model";

export class ShadowTransactionControllers {
  static async cutAll(
    req: Request<{}, {}, CreateShadowCutTransactionType>,
    res: Response<
      ResponseStructure<CustomShadowTransactionResponseType | null>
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
        // last generate
        await PeriodeShadowServices.updateLastGenerate({ tahun: periode });
      }

      return ResponseResult.success<CustomShadowTransactionResponseType | null>(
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

  // find all with riwayat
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
      // get query from validated query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // get id params
      const { id: shadowFeatureId } = res.locals.validatedParams;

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
