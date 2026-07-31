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
      });

      //   check service
      if (!service) return ResponseResult.error(res, 400, "Gagal payment");

      // check nominal and sisa tagihan
      if (service.nominal === sisaTagihan) {
        // update status installment
        await InstallmentServices.updateStatus({
          id: findInstallment.id,
          status: INSTALLMENT_STATUS_TYPE.PAID,
        });
      }

      //   update status tempo
      if (findInstallment.diBayar === 0) {
        // delete notifikasi installmenst
        await NotifikasiTempoServices.deleteByInstallmentId(findInstallment.id);

        // check all paid
        const checkIsAllPaid = await TempoServices.checkAllPaymentPaid({
          id: findInstallment.tempoId,
        });

        // check installmenst overdue
        const checkIsExistOverdue = await TempoServices.checkOverdueByTempoId({
          id: findInstallment.tempoId,
        });

        if (checkIsAllPaid) {
          // update status
          await TempoServices.updateStatusTempo({
            id: findInstallment.tempoId,
            status: TEMPO_STATUS_TYPE.PAID,
          });
        } else if (checkIsExistOverdue === 0) {
          // update status
          await TempoServices.updateStatusTempo({
            id: findInstallment.tempoId,
            status: TEMPO_STATUS_TYPE.PARTIAL,
          });
        }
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
