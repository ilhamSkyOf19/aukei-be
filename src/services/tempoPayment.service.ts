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
        // =====================================================
        // CREATE PAYMENT
        // =====================================================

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

        // =====================================================
        // GET INSTALLMENT
        // =====================================================

        const installment = await tx.tempoInstallment.findUnique({
          where: {
            id: installmentId,
          },

          select: {
            id: true,
            status: true,
            jatuhTempo: true,
          },
        });

        if (!installment) {
          throw new Error(
            `Installment dengan ID ${installmentId} tidak ditemukan`,
          );
        }

        // =====================================================
        // CALCULATE REMAINING BILL
        // =====================================================

        const nominalDibayar = Number(createPayment.nominal);

        // sisaTagihan adalah sisa tagihan sebelum pembayaran
        const sisaSetelahBayar = Math.max(0, sisaTagihan - nominalDibayar);

        // =====================================================
        // CHECK DUE DATE
        // =====================================================

        const now = new Date();

        const isOverdue = installment.jatuhTempo.getTime() < now.getTime();

        // =====================================================
        // UPDATE INSTALLMENT STATUS
        // =====================================================

        let statusInstallment: INSTALLMENT_STATUS_TYPE;

        if (sisaSetelahBayar === 0) {
          // Tagihan installment lunas
          statusInstallment = INSTALLMENT_STATUS_TYPE.PAID;
        } else if (isOverdue) {
          // Masih ada tagihan dan tanggal jatuh tempo sudah lewat
          statusInstallment = INSTALLMENT_STATUS_TYPE.OVERDUE;
        } else {
          // Belum lunas tetapi tanggal jatuh tempo belum lewat
          statusInstallment = INSTALLMENT_STATUS_TYPE.PARTIAL;
        }

        await InstallmentServices.updateStatus({
          id: installmentId,
          status: statusInstallment,
          tx,
        });

        console.log("[UPDATE INSTALLMENT]", {
          installmentId,
          statusSebelumnya: installment.status,
          nominalDibayar,
          sisaTagihanSebelumBayar: sisaTagihan,
          sisaSetelahBayar,
          tanggalJatuhTempo: installment.jatuhTempo,
          now,
          isOverdue,
          statusBaru: statusInstallment,
        });

        // =====================================================
        // DELETE NOTIFICATION
        // =====================================================

        if (diBayar === 0) {
          await NotifikasiTempoServices.deleteByInstallmentId(
            installmentId,
            tx,
          );
        }

        // =====================================================
        // CHECK ALL INSTALLMENTS PAID
        // =====================================================

        const checkIsAllPaid = await TempoServices.checkAllPaymentPaid({
          id: tempoId,
          tx,
        });

        // =====================================================
        // CHECK OVERDUE INSTALLMENTS
        // =====================================================

        const checkIsExistOverdue = await TempoServices.checkOverdueByTempoId({
          id: tempoId,
          tx,
        });

        // =====================================================
        // GET PARENT TEMPO
        // =====================================================

        const tempo = await tx.tempo.findUnique({
          where: {
            id: tempoId,
          },

          select: {
            id: true,
            status: true,
          },
        });

        if (!tempo) {
          throw new Error(`Tempo dengan ID ${tempoId} tidak ditemukan`);
        }

        console.log("[CHECK PARENT TEMPO]", {
          tempoId,
          statusSebelumnya: tempo.status,
          checkIsAllPaid,
          checkIsExistOverdue,
        });

        // =====================================================
        // PRIORITY 1: OVERDUE
        // =====================================================

        if (Number(checkIsExistOverdue) > 0) {
          if (tempo.status === TEMPO_STATUS_TYPE.PARTIAL) {
            await TempoServices.updateStatusTempo({
              id: tempoId,
              status: TEMPO_STATUS_TYPE.OVERDUE,
              tx,
            });

            console.log("[UPDATE PARENT TEMPO]", {
              tempoId,
              statusBaru: TEMPO_STATUS_TYPE.OVERDUE,
            });
          }

          return createPayment;
        }

        // =====================================================
        // PRIORITY 2: ALL INSTALLMENTS PAID
        // =====================================================

        if (checkIsAllPaid) {
          await TempoServices.updateStatusTempo({
            id: tempoId,
            status: TEMPO_STATUS_TYPE.PAID,
            tx,
          });

          console.log("[UPDATE PARENT TEMPO]", {
            tempoId,
            statusBaru: TEMPO_STATUS_TYPE.PAID,
          });

          return createPayment;
        }

        // =====================================================
        // PRIORITY 3: REMAINING BILL
        // =====================================================

        await TempoServices.updateStatusTempo({
          id: tempoId,
          status: TEMPO_STATUS_TYPE.PARTIAL,
          tx,
        });

        console.log("[UPDATE PARENT TEMPO]", {
          tempoId,
          statusBaru: TEMPO_STATUS_TYPE.PARTIAL,
        });

        return createPayment;
      },
      {
        timeout: 10000,
      },
    );

    // =====================================================
    // RESPONSE
    // =====================================================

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
