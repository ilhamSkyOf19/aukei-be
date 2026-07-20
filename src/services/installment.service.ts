import { dmmfToRuntimeDataModel } from "@prisma/client/runtime/client";
import prisma from "../libs/prisma";
import { ResponseInstallmentType } from "../models/tempoInstallment.model";
import { INSTALLMENT_STATUS_TYPE } from "../types/constant.types";

export class InstallmentServices {
  // find by id
  static async findById(params: {
    id: number;
  }): Promise<
    (ResponseInstallmentType & { tempoId: number; isLast: boolean }) | null
  > {
    const result = await prisma.tempoInstallment.findUnique({
      where: {
        id: params.id,
      },
      select: {
        id: true,
        cicilanKe: true,
        jatuhTempo: true,
        nominal: true,
        tanggalLunas: true,
        status: true,
        tempoId: true,
        tempo: {
          select: {
            jumlahCicilan: true,
          },
        },
        tempoPayments: {
          select: {
            nominal: true,
          },
        },
      },
    });

    if (!result) return null;

    // is last
    const isLast: boolean = result.cicilanKe === result.tempo.jumlahCicilan;

    return {
      id: result.id,
      tempoId: result.tempoId,
      jatuhTempo: result.jatuhTempo,
      nominal: Number(result.nominal),
      cicilanKe: result.cicilanKe,
      status: result.status as INSTALLMENT_STATUS_TYPE,
      tanggalLunas: result.tanggalLunas,
      isLast,
      diBayar: result.tempoPayments.reduce(
        (acc, curr) => acc + Number(curr.nominal),
        0,
      ),
    };
  }

  //   update status
  static async updateStatus(params: {
    id: number;
    status: INSTALLMENT_STATUS_TYPE;
  }): Promise<ResponseInstallmentType | null> {
    const result = await prisma.tempoInstallment.update({
      where: {
        id: params.id,
      },
      data: {
        status: params.status,
        tanggalLunas:
          params.status === INSTALLMENT_STATUS_TYPE.PAID ? new Date() : null,
      },
      select: {
        id: true,
        cicilanKe: true,
        jatuhTempo: true,
        nominal: true,
        tanggalLunas: true,
        status: true,
        tempoPayments: {
          select: {
            nominal: true,
          },
        },
      },
    });

    if (!result) return null;

    return {
      id: result.id,
      jatuhTempo: result.jatuhTempo,
      nominal: Number(result.nominal),
      cicilanKe: result.cicilanKe,
      status: result.status as INSTALLMENT_STATUS_TYPE,
      tanggalLunas: result.tanggalLunas,
      diBayar: result.tempoPayments.reduce(
        (acc, curr) => acc + Number(curr.nominal),
        0,
      ),
    };
  }
}
