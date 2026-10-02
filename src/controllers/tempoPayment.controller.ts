import { NextFunction, Request, Response } from "express";
import {
  CreateTempoPaymentType,
  ResponseTempoPaymentType,
} from "../models/tempoPayment.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { InstallmentServices } from "../services/installment.service";
import { TempoPaymentServices } from "../services/tempoPayment.service";
import { TempoServices } from "../services/tempo.service";
import {
  INSTALLMENT_STATUS_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import { NotifikasiTempoServices } from "../services/notifikasiTempo.service";
export class TempoPaymentControllers {
  // payment
  static async payment(
    req: AuthRequest<{}, {}, CreateTempoPaymentType>,
    res: Response<ResponseStructure<ResponseTempoPaymentType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { installmentId, keterangan, nominal, metodePembayaran } = req.body;

      // get id from params
      const kasirId = req.data?.id;

      // check installment id
      const findInstallment = await InstallmentServices.findById({
        id: installmentId,
      });

      // check
      if (!findInstallment)
        return ResponseResult.error(res, 400, "installment tidak ditemukan");

      // get sisa tagihan
      const sisaTagihan = findInstallment.nominal - findInstallment.diBayar;

      console.log("DATA", findInstallment);
      console.log("NOMINAL", findInstallment.nominal);
      console.log("DI BAYAR", findInstallment.diBayar);
      console.log("SISA TAGIHAN", sisaTagihan);

      //   check request nominal
      if (nominal > sisaTagihan)
        return ResponseResult.error(
          res,
          400,
          "Nominal melebihi sisa tagihan yang harus dibayarkan",
        );

      const finalKeterangan =
        keterangan && keterangan !== ""
          ? keterangan
          : `Pembayaran Cicilan Ke ${findInstallment.cicilanKe}`;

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

      //   check service
      if (!service) return ResponseResult.error(res, 400, "Gagal payment");

      return ResponseResult.success<ResponseTempoPaymentType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
