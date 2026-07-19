import { differenceInCalendarDays, endOfDay } from "date-fns";
import prisma from "../libs/prisma";
import {
  CreateTempoForServiceType,
  DataTempoForResponseType,
  ResponseStatistikTempo,
  ResponseTempoType,
  ResponseTempoWithPelangganWithMetaType,
  toResponseTempo,
} from "../models/tempo.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { IPelangganType } from "../models/pelanggan.model";

export class TempoServices {
  // create
  static async create(
    data: CreateTempoForServiceType,
  ): Promise<ResponseTempoType | null> {
    // get data
    const {
      installments,
      periode,
      jumlahCicilan,
      uangMuka,
      transactionId,
      totalTagihan,
    } = data;

    // call api
    const result = await prisma.tempo.create({
      data: {
        transactionId,
        periode,
        totalTagihan,
        jumlahCicilan,
        uangMuka: uangMuka || 0,
        installments: {
          create: installments.map((item) => ({
            cicilanKe: item.cicilanKe,
            jatuhTempo: endOfDay(item.jatuhTempo),
            nominal: item.nominal,
          })),
        },
      },
      select: {
        id: true,
        transactionId: true,
        totalTagihan: true,
        periode: true,
        jumlahCicilan: true,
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

  // // find with pelanggan
  static async statistik(): Promise<ResponseStatistikTempo> {
    const result = await prisma.tempo.findMany({
      select: {
        transaction: {
          select: {
            pelangganId: true,
          },
        },

        installments: {
          select: {
            status: true,
            nominal: true,
          },
        },
      },
    });

    const totalPelanggan = new Set(
      result.map((item) => item.transaction.pelangganId),
    ).size;

    const totalTransaksiKredit = result.length;

    const totalTagihanBelumSelesai = result.reduce((sum, tempo) => {
      return (
        sum +
        tempo.installments.reduce((subtotal, installment) => {
          return installment.status === INSTALLMENT_STATUS_TYPE.PAID
            ? subtotal
            : subtotal + Number(installment.nominal);
        }, 0)
      );
    }, 0);

    const totalTagihanSelesai = result.reduce((sum, tempo) => {
      return (
        sum +
        tempo.installments.reduce((subtotal, installment) => {
          return installment.status !== INSTALLMENT_STATUS_TYPE.PAID
            ? subtotal
            : subtotal + Number(installment.nominal);
        }, 0)
      );
    }, 0);

    const totalTagihanJatuhTempo = result.reduce((sum, tempo) => {
      return (
        sum +
        tempo.installments.reduce((subtotal, installment) => {
          return installment.status !== INSTALLMENT_STATUS_TYPE.OVERDUE
            ? subtotal
            : subtotal + Number(installment.nominal);
        }, 0)
      );
    }, 0);

    return {
      totalPelanggan,
      totalTransaksiKredit,
      totalTagihanBelumSelesai,
      totalTagihanSelesai,
      totalTagihanJatuhTempo,
    };
  }

  // find with pelanggan
  static async findWithPelanggan(
    query: PaginationType & {
      status: TEMPO_STATUS_TYPE;
    },
  ): Promise<ResponseTempoWithPelangganWithMetaType | null> {
    // get query
    const { limit = 8, page = 1, search, sort, status } = query;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    //  conditional
    const conditional: Prisma.PelangganWhereInput = {
      transactions: {
        some: {
          metodePembayaran: PAYMENT_METHOD_TYPE.TEMPO,
          tempo: {
            ...(status && {
              status,
            }),
          },
        },
      },

      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
          {
            noWa: {
              contains: search,
            },
          },
          {
            transactions: {
              some: {
                nomorTransaksi: {
                  contains: search,
                },
              },
            },
          },
        ],
      }),
    };

    const totalData = await prisma.pelanggan.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.pelanggan.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
      select: {
        id: true,
        nama: true,
        noWa: true,
        transactions: {
          where: {
            metodePembayaran: PAYMENT_METHOD_TYPE.TEMPO,
            tempo: {
              ...(status && {
                status,
              }),
            },
          },
          select: {
            tempo: {
              select: {
                status: true,
                totalTagihan: true,
                installments: {
                  select: {
                    status: true,
                    nominal: true,
                    jatuhTempo: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // check result
    if (!result) return null;

    console.log(JSON.stringify(result, null, 2));

    const data: DataTempoForResponseType[] = result.map((pelanggan) => {
      const tempos = pelanggan.transactions
        .map((transaction) => transaction.tempo)
        .filter((tempo): tempo is NonNullable<typeof tempo> => tempo !== null);

      const totalTransaksiTempo = tempos.length;

      let tagihanBelumLunas = 0;
      let tagihanLunas = 0;

      let jatuhTempoTerdekat: Date | undefined;

      const priority: Record<TEMPO_STATUS_TYPE, number> = {
        PAID: 0,
        UNPAID: 1,
        PARTIAL: 2,
        OVERDUE: 3,
      };

      let status: TEMPO_STATUS_TYPE = TEMPO_STATUS_TYPE.PAID;

      for (const tempo of tempos) {
        const nominal = Number(tempo.totalTagihan);

        if (tempo.status === TEMPO_STATUS_TYPE.PAID) {
          tagihanLunas += nominal;
        } else {
          tagihanBelumLunas += nominal;
        }

        const nearestInstallment = tempo.installments.find(
          (item) => item.status !== "PAID",
        );

        if (
          nearestInstallment &&
          (!jatuhTempoTerdekat ||
            nearestInstallment.jatuhTempo < jatuhTempoTerdekat)
        ) {
          jatuhTempoTerdekat = nearestInstallment.jatuhTempo;
        }

        if (priority[tempo.status] > priority[status]) {
          status = tempo.status as TEMPO_STATUS_TYPE;
        }
      }

      return {
        id: pelanggan.id,

        pelanggan: {
          id: pelanggan.id,
          nama: pelanggan.nama,
          noWa: pelanggan.noWa,
        },

        totalTransaksiTempo,

        tagihanBelumLunas,

        tagihanLunas,

        jatuhTempoTerdekat,

        status,
      };
    });

    return {
      data: data,
      meta: {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    };
  }
}
