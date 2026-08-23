import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateTempoForRequestType,
  CreateTempoForServiceType,
  ResponseStatistikTempo,
  ResponseTempoType,
  ResponseTempoWithInstallment,
  ResponseTempoWithPelangganDetailType,
  ResponseTempoWithPelangganDetailWithMetaType,
  ResponseTempoWithPelangganWithMetaType,
} from "../models/tempo.model";
import { PaginationType } from "../models/pagination.model";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { TempoServices } from "../services/tempo.service";
import { PelangganServices } from "../services/pelanggan.service";
import { ResponseHistoryPaymentWithMetaType } from "../models/tempoInstallment.model";
import { InstallmentServices } from "../services/installment.service";
import { TransactionServices } from "../services/transaction.service";
import { AuthRequest } from "../types/request.type";

export class TempoControllers {
  // find tempo with pelanggan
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
      // get query
      const { status, limit, page, search, sort } = res.locals.validatedQuery;

      // call service

      const service = await TempoServices.findWithPelanggan({
        ...(status && { status: status.toUpperCase() as TEMPO_STATUS_TYPE }),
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

  static async createTempo(
    req: AuthRequest<{}, {}, CreateTempoForRequestType>,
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

      // chekc
      if (!kasirId) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      // check transaction
      const transaction = await TransactionServices.findById(transactionId);

      if (!transaction) {
        return ResponseResult.error(res, 404, "Data transaksi tidak tersedia", [
          "not_existing_transaction",
        ]);
      }

      // create / overwrite tempo
      const result = await TempoServices.create({
        kasirId,

        paymentUangMuka,

        transactionId: transactionId,

        periode: periode,

        jumlahCicilan: jumlahCicilan,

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
        "success create tempo",
      );
    } catch (error) {
      next(error);
    }
  }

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
      // get query
      const { status, limit, page, search, sort } = res.locals.validatedQuery;

      // get params
      const { pelangganId } = res.locals.validatedParams;

      // chekc pelanggan
      const findPelanggan = await PelangganServices.findById(pelangganId);

      if (!findPelanggan)
        return ResponseResult.error(res, 400, "pelanggan tidak ditemukan");

      // call service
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

  // statsitik
  static async statistik(
    _req: Request,
    res: Response<ResponseStructure<ResponseStatistikTempo | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await TempoServices.statistik({});

      return ResponseResult.success<ResponseStatistikTempo | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statsitik pelanggan
  static async statistikDetailPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTempo | null>,
      {
        validatedParams: {
          pelangganId: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { pelangganId } = res.locals.validatedParams;

      // find pelanggan
      const findPelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!findPelanggan)
        return ResponseResult.error(res, 400, "pelanggan tidak ditemukan");

      const service = await TempoServices.statistik({ pelangganId });

      if (!service)
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");

      return ResponseResult.success<ResponseStatistikTempo | null>(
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

  // find tempo with installmenst by tempo id
  static async findWithInstallmentsByTempoId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTempoWithInstallment | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id: tempoId } = res.locals.validatedParams;

      const service = await TempoServices.findWithInstallmentsByTempoId({
        tempoId,
      });

      return ResponseResult.success<ResponseTempoWithInstallment | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find history payment installment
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
      // get id
      const { id: tempoId } = res.locals.validatedParams;

      // get query
      const { cicilanKe, limit, page, sort } = res.locals.validatedQuery;

      // call service
      const service = await InstallmentServices.historyPayment({
        tempoId: tempoId!,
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
