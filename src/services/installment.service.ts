import { dmmfToRuntimeDataModel } from "@prisma/client/runtime/client";
import prisma from "../libs/prisma";
import {
  ResponseHistoryPaymentWithMetaType,
  ResponseTempoInstallmentType,
} from "../models/tempoInstallment.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
} from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";

export class InstallmentServices {
  // find by id
  static async findById(params: {
    id: number;
  }): Promise<
    (ResponseTempoInstallmentType & { tempoId: number; isLast: boolean }) | null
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
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseTempoInstallmentType | null> {
    const result = await (params.tx ?? prisma).tempoInstallment.update({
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

  // find riwayat
  static async historyPayment(params: {
    tempoId: number;
    query: PaginationType & {
      cicilanKe?: number;
    };
  }): Promise<ResponseHistoryPaymentWithMetaType | null> {
    // get params
    const {
      tempoId,
      query: { cicilanKe = 1, limit = 8, page = 1, sort },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    // cari installment berdasarkan tempo + cicilan
    const installment = await prisma.tempoInstallment.findFirst({
      where: {
        tempoId,
        cicilanKe,
      },
      select: {
        id: true,
        cicilanKe: true,
        status: true,
      },
    });

    if (!installment) {
      return null;
    }

    // total data payment
    const totalData = await prisma.tempoPayment.count({
      where: {
        tempoInstallmentId: installment.id,
      },
    });

    const totalPage = Math.max(1, Math.ceil(totalData / limit));

    // riwayat pembayaran
    const payments = await prisma.tempoPayment.findMany({
      where: {
        tempoInstallmentId: installment.id,
      },

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        tanggalBayar: sort === "asc" ? "asc" : "desc",
      },

      select: {
        id: true,
        nominal: true,
        tanggalBayar: true,
        keterangan: true,
        metodePembayaran: true,
        kasir: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    return {
      data: {
        cicilanKe: installment.cicilanKe,
        status: installment.status as INSTALLMENT_STATUS_TYPE,
        payments: payments.map((item) => ({
          id: item.id,
          kasir: item.kasir,
          nominal: Number(item.nominal),
          tanggalBayar: item.tanggalBayar,
          keterangan: item.keterangan,
          metodePembayaran: item.metodePembayaran as Exclude<
            PAYMENT_METHOD_TYPE,
            "TEMPO"
          >,
        })),
      },
      meta: {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    };
  }
}
