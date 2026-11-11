import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  RequestCreateTempoType,
  ResponseStatistikTempoType,
  ResponseTempoType,
  ResponseTempoWithInstallmentType,
  ResponseTempoWithPelangganDetailWithMetaType,
  ResponseTempoWithPelangganWithMetaType,
} from "../models/tempo.model";
import { PaginationType } from "../models/pagination.model";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { TempoServices } from "../services/tempo.service";
import { PelangganServices } from "../services/pelanggan.service";
import { ResponseHistoryPaymentWithMetaType } from "../models/tempoInstallment.model";
import { InstallmentServices } from "../services/installment.service";
import { TransactionServices } from "../services/transaction.service";
import { AuthRequest } from "../types/request.type";

export class TempoControllers {
  // FIND ALL
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTempoWithPelangganWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          status: Lowercase<TEMPO_STATUS_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { status, limit, page, search, sort } = res.locals.validatedQuery;

      const service = await TempoServices.findWithPelanggan({
        ...(status && {
          status: status.toUpperCase() as TEMPO_STATUS_TYPE,
        }),
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponseTempoWithPelangganWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // CREATE TEMPO
  static async createTempo(
    req: AuthRequest<{}, {}, RequestCreateTempoType>,
    res: Response<ResponseStructure<ResponseTempoType | null>>,
    next: NextFunction,
  ) {
    try {
      const {
        installments,
        jumlahCicilan,
        periode,
        transactionId,
        uangMuka,
        paymentUangMuka,
      } = req.body;

      const kasirId = req.data?.id;

      if (!kasirId) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      const transaction = await TransactionServices.findById(transactionId);

      if (!transaction) {
        return ResponseResult.error(
          res,
          404,
          "Data transaksi tidak ditemukan",
          ["not_existing_transaction"],
        );
      }

      const result = await TempoServices.create({
        kasirId,
        paymentUangMuka,
        transactionId,
        periode,
        jumlahCicilan,
        totalTagihan: Number(transaction.totalBayar) - Number(uangMuka ?? 0),
        uangMuka: uangMuka ?? 0,
        installments: installments ?? [],
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal membuat tempo");
      }

      return ResponseResult.success<ResponseTempoType | null>(
        result,
        res,
        201,
        "Tempo berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL BY PELANGGAN
  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTempoWithPelangganDetailWithMetaType | null>,
      {
        validatedParams: {
          pelangganId: number;
        };
        validatedQuery: PaginationType & {
          status: Lowercase<Exclude<TEMPO_STATUS_TYPE, "PARTIAL" | "OVERDUE">>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { status, limit, page, search, sort } = res.locals.validatedQuery;

      const { pelangganId } = res.locals.validatedParams;

      const findPelanggan = await PelangganServices.findById(pelangganId);

      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      const service = await TempoServices.findByPelangganId({
        pelangganId: findPelanggan.id,
        query: {
          ...(status && {
            status: status.toUpperCase() as Exclude<
              TEMPO_STATUS_TYPE,
              "PARTIAL" | "OVERDUE"
            >,
          }),
          limit,
          page,
          search,
          sort,
        },
      });

      return ResponseResult.success<ResponseTempoWithPelangganDetailWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK TEMPO
  static async statistik(
    _req: Request,
    res: Response<ResponseStructure<ResponseStatistikTempoType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await TempoServices.statistik({});

      return ResponseResult.success<ResponseStatistikTempoType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK TEMPO PELANGGAN
  static async statistikDetailPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTempoType | null>,
      {
        validatedParams: {
          pelangganId: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { pelangganId } = res.locals.validatedParams;

      const findPelanggan = await PelangganServices.findById(pelangganId);

      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      const service = await TempoServices.statistik({ pelangganId });

      if (!service) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      return ResponseResult.success<ResponseStatistikTempoType | null>(
        {
          ...service,
          pelanggan: {
            id: findPelanggan.id,
            nama: findPelanggan.nama,
            noWa: findPelanggan.noWa,
            isActive: findPelanggan.isActive,
          },
        },
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND TEMPO WITH INSTALLMENTS
  static async findWithInstallmentsByTempoId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTempoWithInstallmentType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: tempoId } = res.locals.validatedParams;

      const service = await TempoServices.findWithInstallmentsByTempoId({
        tempoId,
      });

      return ResponseResult.success<ResponseTempoWithInstallmentType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND HISTORY PAYMENT INSTALLMENT
  static async findHistoryPaymentInstallmentByTempoId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseHistoryPaymentWithMetaType | null>,
      {
        validatedParams: {
          id: number;
        };
        validatedQuery: Omit<PaginationType, "search"> & {
          cicilanKe?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: tempoId } = res.locals.validatedParams;

      const { cicilanKe, limit, page, sort } = res.locals.validatedQuery;

      const service = await InstallmentServices.historyPayment({
        tempoId,
        query: {
          cicilanKe,
          limit,
          page,
          sort,
        },
      });

      return ResponseResult.success<ResponseHistoryPaymentWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
