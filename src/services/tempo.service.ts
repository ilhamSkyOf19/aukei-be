import prisma from "../libs/prisma";
import {
  CreateTempoForServiceType,
  DataTempoType,
  ResponseTempoType,
  toResponseTempo,
} from "../models/tempo.model";
import {
  INSTALLMENT_STATUS_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";

export class TempoServices {
  // create
  static async create(
    data: CreateTempoForServiceType,
  ): Promise<ResponseTempoType | null> {
    // get data
    const {
      installments,
      jumlahCicilan,
      tenor,
      uangMuka,
      transactionId,
      totalTagihan,
    } = data;

    // call api
    const result = await prisma.tempo.create({
      data: {
        transactionId,
        jumlahCicilan,
        totalTagihan,
        tenor,
        uangMuka: uangMuka || 0,
        installments: {
          create: installments.map((item) => ({
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: item.nominal,
          })),
        },
      },
      select: {
        id: true,
        transactionId: true,
        totalTagihan: true,
        jumlahCicilan: true,
        tenor: true,
        uangMuka: true,
        status: true,
        installments: {
          select: {
            id: true,
            cicilanKe: true,
            jatuhTempo: true,
            nominal: true,
            status: true,
            tanggalLunas: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        payments: {
          select: {
            id: true,
            nominal: true,
            tanggalBayar: true,
            keterangan: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    // return
    return toResponseTempo({
      ...result,
      totalTagihan: Number(result.totalTagihan),
      uangMuka: Number(result.uangMuka || 0),
      status: result.status as TEMPO_STATUS_TYPE,
      installments: result.installments.map((item) => ({
        ...item,
        status: item.status as INSTALLMENT_STATUS_TYPE,
        nominal: Number(item.nominal),
      })),
      payments: result.payments.map((item) => ({
        ...item,
        nominal: Number(item.nominal),
      })),
    });
  }
}
