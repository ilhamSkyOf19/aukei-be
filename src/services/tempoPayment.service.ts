import prisma from "../libs/prisma";
import {
  CreateTempoPaymentType,
  ResponseTempoPaymentType,
  toResponseTempoPaymentType,
} from "../models/tempoPayment.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { InstallmentServices } from "./installment.service";
import { NotifikasiTempoServices } from "./notifikasiTempo.service";
import { TempoServices } from "./tempo.service";

export class TempoPaymentServices {
  // create
  static async payment(
    req: CreateTempoPaymentType & {
      kasirId: number;
      sisaTagihan: number;
      diBayar: number;
      tempoId: number;
    },
  ): Promise<ResponseTempoPaymentType | null> {
    const {
      installmentId,
      nominal: nominalRequest,
      keterangan,
      metodePembayaran,
      kasirId,
      sisaTagihan,
      diBayar,
      tempoId,
    } = req;
    const result = await prisma.$transaction(
      async (tx) => {
        const createPayment = await tx.tempoPayment.create({
          data: {
            kasirId,
            nominal: nominalRequest,
            keterangan,
            tempoInstallmentId: installmentId,
            tanggalBayar: new Date(),
            metodePembayaran,
          },
          select: {
            id: true,
            nominal: true,
            keterangan: true,
            tanggalBayar: true,
            metodePembayaran: true,
            tempoInstallmentId: true,
            createdAt: true,
            updatedAt: true,
            kasir: {
              select: {
                id: true,
                nama: true,
              },
            },
          },
        });

        // update  paid
        if (Number(createPayment.nominal) === sisaTagihan) {
          await InstallmentServices.updateStatus({
            id: installmentId,
            status: INSTALLMENT_STATUS_TYPE.PAID,
            tx,
          });
        } else {
          await InstallmentServices.updateStatus({
            id: installmentId,
            status: INSTALLMENT_STATUS_TYPE.PARTIAL,
            tx,
          });
        }

        //   update status tempo
        if (diBayar === 0) {
          // delete notifikasi installmenst
          await NotifikasiTempoServices.deleteByInstallmentId(
            installmentId,
            tx,
          );

          // check all paid
          const checkIsAllPaid = await TempoServices.checkAllPaymentPaid({
            id: tempoId,
            tx,
          });

          // check installmenst overdue
          const checkIsExistOverdue = await TempoServices.checkOverdueByTempoId(
            {
              id: tempoId,
              tx,
            },
          );

          if (checkIsAllPaid) {
            // update status
            await TempoServices.updateStatusTempo({
              id: tempoId,
              status: TEMPO_STATUS_TYPE.PAID,
              tx,
            });
          } else if (checkIsExistOverdue === 0) {
            // update status
            await TempoServices.updateStatusTempo({
              id: tempoId,
              status: TEMPO_STATUS_TYPE.PARTIAL,
              tx,
            });
          }
        }

        return createPayment;
      },
      {
        timeout: 10000,
      },
    );

    // check
    if (!result) return null;

    const { tempoInstallmentId, nominal, ...resultSlice } = result;

    return toResponseTempoPaymentType({
      ...resultSlice,
      nominal: Number(nominal),
      installmentId: tempoInstallmentId,
      metodePembayaran: result.metodePembayaran as Exclude<
        PAYMENT_METHOD_TYPE,
        "TEMPO"
      >,
      kasir: result.kasir,
    });
  }
}
