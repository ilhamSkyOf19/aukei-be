import prisma from "../libs/prisma";
import {
  CreateTempoPaymentType,
  ResponseTempoPaymentType,
  toResponseTempoPaymentType,
} from "../models/tempoPayment.model";
import { PAYMENT_METHOD_TYPE } from "../types/constant.types";

export class TempoPaymentServices {
  // create
  static async payment(
    req: CreateTempoPaymentType & {
      kasirId: number;
    },
  ): Promise<ResponseTempoPaymentType | null> {
    const {
      installmentId,
      nominal: nominalRequest,
      keterangan,
      metodePembayaran,
      kasirId,
    } = req;
    const result = await prisma.tempoPayment.create({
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
