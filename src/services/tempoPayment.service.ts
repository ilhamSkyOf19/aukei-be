import prisma from "../libs/prisma";
import {
  CreateTempoPaymentType,
  ResponseTempoPaymentType,
  toResponseTempoPaymentType,
} from "../models/tempoPayment.model";

export class TempoPaymentServices {
  // create
  static async payment(
    req: CreateTempoPaymentType,
  ): Promise<ResponseTempoPaymentType | null> {
    const { installmentId, nominal: nominalRequest, keterangan } = req;
    const result = await prisma.tempoPayment.create({
      data: {
        nominal: nominalRequest,
        keterangan,
        tempoInstallmentId: installmentId,
        tanggalBayar: new Date(),
      },
      select: {
        id: true,
        nominal: true,
        keterangan: true,
        tanggalBayar: true,
        tempoInstallmentId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // check
    if (!result) return null;

    const { tempoInstallmentId, nominal, ...resultSlice } = result;

    return toResponseTempoPaymentType({
      ...resultSlice,
      nominal: Number(nominal),
      installmentId: tempoInstallmentId,
    });
  }
}
