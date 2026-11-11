import { NextFunction, Response } from "express";
import {
  RequestCreateTempoPaymentType,
  ResponseTempoPaymentType,
} from "../models/tempoPayment.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { InstallmentServices } from "../services/installment.service";
import { TempoPaymentServices } from "../services/tempoPayment.service";
import { AuthRequest } from "../types/request.type";

export class TempoPaymentControllers {
  // PAYMENT
  static async payment(
    req: AuthRequest<{}, {}, RequestCreateTempoPaymentType>,
    res: Response<ResponseStructure<ResponseTempoPaymentType | null>>,
    next: NextFunction,
  ) {
    try {
      const { installmentId, keterangan, nominal, metodePembayaran } = req.body;

      const kasirId = req.data?.id;

      const findInstallment = await InstallmentServices.findById({
        id: installmentId,
      });

      if (!findInstallment) {
        return ResponseResult.error(res, 400, "Data cicilan tidak ditemukan");
      }

      const sisaTagihan = findInstallment.nominal - findInstallment.diBayar;

      if (nominal > sisaTagihan) {
        return ResponseResult.error(
          res,
          400,
          "Nominal pembayaran melebihi sisa tagihan",
        );
      }

      const finalKeterangan =
        keterangan && keterangan !== ""
          ? keterangan
          : `Pembayaran cicilan ke-${findInstallment.cicilanKe}`;

      const service = await TempoPaymentServices.payment({
        kasirId: kasirId ?? 0,
        installmentId: findInstallment.id,
        nominal,
        keterangan: finalKeterangan,
        metodePembayaran,
        sisaTagihan,
        diBayar: findInstallment.diBayar,
        tempoId: findInstallment.tempoId,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memproses pembayaran cicilan",
        );
      }

      return ResponseResult.success<ResponseTempoPaymentType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
