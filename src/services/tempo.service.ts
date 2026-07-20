import { differenceInCalendarDays, endOfDay } from "date-fns";
import prisma from "../libs/prisma";
import {
  CreateTempoForServiceType,
  DataTempoForResponseType,
  ResponseStatistikTempo,
  ResponseTempoType,
  ResponseTempoWithPelangganDetailType,
  ResponseTempoWithPelangganDetailWithMetaType,
  ResponseTempoWithPelangganWithMetaType,
  toResponseTempo,
} from "../models/tempo.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";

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
  static async statistik(params: {
    pelangganId?: number;
  }): Promise<ResponseStatistikTempo> {
    const result = await prisma.tempo.findMany({
      where: {
        ...(params.pelangganId !== undefined && {
          transaction: {
            pelangganId: params.pelangganId,
          },
        }),
      },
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
        for (const installment of tempo.installments) {
          const nominal = Number(installment.nominal);

          if (installment.status === "PAID") {
            tagihanLunas += nominal;
          } else if (
            installment.status === "UNPAID" ||
            installment.status === "OVERDUE"
          ) {
            tagihanBelumLunas += nominal;
          }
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

  // find detail with id pelanggan
  static async findByPelangganId(params: {
    pelangganId: number;
    query: PaginationType & {
      status: Exclude<TEMPO_STATUS_TYPE, "PARTIAL" | "OVERDUE">;
    };
  }): Promise<ResponseTempoWithPelangganDetailWithMetaType | null> {
    // get query
    const {
      query: { limit = 8, page = 1, search, sort, status },
      pelangganId,
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.TempoWhereInput = {
      transaction: {
        pelangganId,

        ...(search && {
          nomorTransaksi: {
            contains: search,
          },
        }),
      },

      ...(status && {
        status:
          status === TEMPO_STATUS_TYPE.PAID
            ? TEMPO_STATUS_TYPE.PAID
            : {
                in: [
                  TEMPO_STATUS_TYPE.UNPAID,
                  TEMPO_STATUS_TYPE.PARTIAL,
                  TEMPO_STATUS_TYPE.OVERDUE,
                ],
              },
      }),
    };

    const totalData = await prisma.tempo.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.tempo.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        transaction: {
          select: {
            nomorTransaksi: true,
          },
        },
        id: true,
        jumlahCicilan: true,
        periode: true,
        status: true,
        totalTagihan: true,
        uangMuka: true,
        createdAt: true,
        installments: {
          select: {
            status: true,
            nominal: true,
            jatuhTempo: true,
          },
        },
      },
    });

    if (!result) return null;

    const finalResult: ResponseTempoWithPelangganDetailType[] = result.map(
      (item) => {
        let tagihanBelumLunas: number = 0;
        let tagihanLunas: number = 0;
        let sisaCicilanBelumSelesai: number = 0;

        let jatuhTempoTerdekat: Date | undefined;

        for (const installment of item.installments) {
          const nominal = Number(installment.nominal);

          if (installment.status === "PAID") {
            tagihanLunas += nominal;
          } else {
            tagihanBelumLunas += nominal;
            sisaCicilanBelumSelesai++;

            if (
              !jatuhTempoTerdekat ||
              installment.jatuhTempo < jatuhTempoTerdekat
            ) {
              jatuhTempoTerdekat = installment.jatuhTempo;
            }
          }
        }

        return {
          id: item.id,
          nomorTransaksi: item.transaction.nomorTransaksi,
          tanggalTransaksi: item.createdAt,
          totalTagihan: Number(item.totalTagihan),
          jumlahCicilan: item.jumlahCicilan,
          sisaCicilanBelumSelesai,
          metodePembayaran: PAYMENT_METHOD_TYPE.TEMPO,
          periode: item.periode,
          status: item.status as TEMPO_STATUS_TYPE,
          tenor: item.periode * item.jumlahCicilan,
          tagihanBelumLunas,
          tagihanLunas,
          jatuhTempoTerdekat,
        };
      },
    );

    return {
      data: finalResult,
      meta: {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    };
  }
}
