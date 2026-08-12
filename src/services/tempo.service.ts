import { differenceInCalendarDays, endOfDay } from "date-fns";
import prisma from "../libs/prisma";
import {
  CreateTempoForServiceType,
  CreateTempoNonWithInstallmentForServiceType,
  DataTempoForResponseType,
  ResponseNonInstallmentTempoType,
  ResponseStatistikTempo,
  ResponseTempoType,
  ResponseTempoWithInstallment,
  ResponseTempoWithPelangganDetailType,
  ResponseTempoWithPelangganDetailWithMetaType,
  ResponseTempoWithPelangganWithMetaType,
  toResponseTempo,
} from "../models/tempo.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { ITempoInstallmentType } from "../models/tempoInstallment.model";

export class TempoServices {
  static getTotalPayment(
    payments: {
      nominal: Prisma.Decimal;
    }[],
  ) {
    return payments.reduce((sum, payment) => {
      return sum + Number(payment.nominal);
    }, 0);
  }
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

    const status: TEMPO_STATUS_TYPE = installments.some(
      (item) => item.status === INSTALLMENT_STATUS_TYPE.OVERDUE,
    )
      ? TEMPO_STATUS_TYPE.OVERDUE
      : TEMPO_STATUS_TYPE.UNPAID;

    // call api
    const result = await prisma.tempo.create({
      data: {
        transactionId,
        periode,
        totalTagihan,
        jumlahCicilan,
        status,
        uangMuka: uangMuka || 0,
        installments: {
          create: installments.map((item) => ({
            cicilanKe: item.cicilanKe,
            jatuhTempo: endOfDay(item.jatuhTempo),
            nominal: item.nominal,
            status: item.status,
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
            tempoPayments: {
              select: {
                id: true,
                nominal: true,
                tanggalBayar: true,
                keterangan: true,
                createdAt: true,
                updatedAt: true,
                kasir: {
                  select: {
                    id: true,
                    nama: true,
                  },
                },
              },
            },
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
        payments: item.tempoPayments.map((item) => ({
          ...item,
          nominal: Number(item.nominal),
        })),
      })),
    });
  }

  // create non with installment
  static async createNonWithInstallment(
    data: CreateTempoNonWithInstallmentForServiceType,
  ): Promise<ResponseNonInstallmentTempoType | null> {
    // get data
    const { periode, jumlahCicilan, uangMuka, transactionId, totalTagihan } =
      data;

    // call api
    const result = await prisma.tempo.create({
      data: {
        transactionId,
        periode,
        totalTagihan,
        jumlahCicilan,
        uangMuka: uangMuka || 0,
      },
      select: {
        id: true,
        transactionId: true,
        totalTagihan: true,
        periode: true,
        jumlahCicilan: true,
        uangMuka: true,
        status: true,

        createdAt: true,
        updatedAt: true,
      },
    });

    // return
    return {
      ...result,
      totalTagihan: Number(result.totalTagihan),
      uangMuka: Number(result.uangMuka || 0),
      status: result.status as TEMPO_STATUS_TYPE,
    };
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
            tempoPayments: {
              select: {
                nominal: true,
                metodePembayaran: true,
              },
            },
          },
        },
      },
    });

    const totalPelanggan = new Set(
      result.map((item) => item.transaction.pelangganId),
    ).size;

    const totalTransaksiKredit = result.length;

    const installments = result.flatMap((tempo) =>
      tempo.installments.map((installment) => {
        const totalDibayar = installment.tempoPayments.reduce(
          (sum, payment) => sum + Number(payment.nominal),
          0,
        );

        return {
          status: installment.status,
          nominal: Number(installment.nominal),
          totalDibayar,
          sisa: Math.max(0, Number(installment.nominal) - totalDibayar),
        };
      }),
    );

    const totalTagihanSelesai = installments.reduce(
      (sum, item) => sum + item.totalDibayar,
      0,
    );

    const totalTagihanBelumSelesai = installments.reduce(
      (sum, item) => sum + item.sisa,
      0,
    );

    const totalTagihanJatuhTempo = installments.reduce(
      (sum, item) =>
        item.status === INSTALLMENT_STATUS_TYPE.OVERDUE ? sum + item.sisa : sum,
      0,
    );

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
            tempoPayments: {
              select: {
                id: true,
                nominal: true,
              },
            },
          },
        },
      },
    });

    if (!result) return null;

    const finalResult: ResponseTempoWithPelangganDetailType[] = result.map(
      (item) => {
        const installments = item.installments.map((installment) => {
          const totalDibayar = installment.tempoPayments.reduce(
            (sum, payment) => sum + Number(payment.nominal),
            0,
          );

          return {
            status: installment.status,
            nominal: Number(installment.nominal),
            totalDibayar,
            sisa: Math.max(0, Number(installment.nominal) - totalDibayar),
          };
        });

        const tagihanLunas = installments.reduce(
          (sum, item) => sum + item.totalDibayar,
          0,
        );

        const tagihanBelumLunas = installments.reduce(
          (sum, item) => sum + item.sisa,
          0,
        );

        let sisaCicilanBelumSelesai: number = 0;

        let jatuhTempoTerdekat: Date | undefined;

        for (const installment of item.installments) {
          const nominal = Number(installment.nominal);

          if (installment.status !== "PAID") {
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

  // find with installments by tempo id
  static async findWithInstallmentsByTempoId(params: {
    tempoId: number;
  }): Promise<ResponseTempoWithInstallment | null> {
    const result = await prisma.tempo.findUnique({
      where: {
        id: params.tempoId,
      },
      select: {
        transaction: {
          select: {
            id: true,
            transactionPayments: {
              select: {
                id: true,
                metodePembayaran: true,
                nominal: true,
                dibayar: true,
                createdAt: true,
                jenis: true,
                kasir: {
                  select: {
                    id: true,
                    nama: true,
                  },
                },
                kembalian: true,
                keterangan: true,
              },
            },
            nomorTransaksi: true,
            pelanggan: {
              select: {
                id: true,
                nama: true,
                noWa: true,
                isActive: true,
              },
            },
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
            id: true,
            status: true,
            nominal: true,
            jatuhTempo: true,
            cicilanKe: true,
            tanggalLunas: true,
            tempoPayments: {
              select: {
                nominal: true,
                tanggalBayar: true,
                keterangan: true,
              },
            },
          },
        },
      },
    });

    if (!result) return null;

    let totalTagihanLunas = 0;
    let totalTagihanBelumLunas = 0;
    let sisaCicilanBelumSelesai = 0;

    const installments: (Pick<
      ITempoInstallmentType,
      "id" | "jatuhTempo" | "nominal" | "tanggalLunas" | "cicilanKe" | "status"
    > & { diBayar: number })[] = [];

    for (const installment of result.installments) {
      const nominal = Number(installment.nominal);

      let totalDibayar = 0;

      for (const payment of installment.tempoPayments) {
        totalDibayar += Number(payment.nominal);
      }

      const sisa = Math.max(0, nominal - totalDibayar);

      totalTagihanLunas += totalDibayar;
      totalTagihanBelumLunas += sisa;

      if (installment.status !== INSTALLMENT_STATUS_TYPE.PAID) {
        sisaCicilanBelumSelesai++;
      }

      installments.push({
        id: installment.id,
        cicilanKe: installment.cicilanKe,
        jatuhTempo: installment.jatuhTempo,
        tanggalLunas: installment.tanggalLunas,
        status: installment.status as INSTALLMENT_STATUS_TYPE,
        nominal,
        diBayar: totalDibayar,
      });
    }

    let uangMuka = 0;

    const paymentTransactions = result.transaction.transactionPayments.map(
      (item) => {
        if (
          item.jenis === TRANSACTION_PAYMENT_STATUS_TYPE.BOOKING_DP ||
          item.jenis === TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP
        ) {
          uangMuka += Number(item.nominal);
        }

        return {
          id: item.id,
          kasir: item.kasir,
          keterangan: item.keterangan,
          metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
          jenis: item.jenis as TRANSACTION_PAYMENT_STATUS_TYPE,
          createdAt: item.createdAt,
          nominal: Number(item.nominal),
          diBayar: Number(item.dibayar ?? 0),
          kembalian: Number(item.kembalian),
        };
      },
    );

    return {
      transactionId: result.transaction.id,
      jumlahCicilan: result.jumlahCicilan,
      pelanggan: result.transaction.pelanggan,
      periode: result.periode,
      sisaCicilanBelumSelesai,
      statusTempo: result.status as TEMPO_STATUS_TYPE,
      tanggalTransaksi: result.createdAt,
      nomorTransaksi: result.transaction.nomorTransaksi,
      uangMuka,
      totalTagihan: Number(result.totalTagihan),
      totalTagihanLunas,
      sisaTagihan: totalTagihanBelumLunas,
      installments,
      paymentTransactions,
    };
  }

  // update status tfempo
  static async updateStatusTempo(params: {
    id: number;
    status: TEMPO_STATUS_TYPE;
    tx?: Prisma.TransactionClient;
  }): Promise<{ id: number; status: TEMPO_STATUS_TYPE } | null> {
    const result = await (params.tx ?? prisma).tempo.update({
      where: {
        id: params.id,
      },
      data: {
        status: params.status,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!result) return null;

    return {
      id: result.id,
      status: result.status as TEMPO_STATUS_TYPE,
    };
  }

  // check total isntallment
  static async checkLunasAndUpdate(params: {
    id: number;
  }): Promise<boolean | null> {
    return prisma.$transaction(async (tx) => {
      const tempo = await tx.tempo.findUnique({
        where: {
          id: params.id,
        },
        select: {
          installments: {
            where: {
              status: {
                in: [
                  INSTALLMENT_STATUS_TYPE.UNPAID,
                  INSTALLMENT_STATUS_TYPE.OVERDUE,
                ],
              },
            },
            select: {
              id: true,
            },
          },
        },
      });

      // Tempo tidak ditemukan
      if (!tempo) return null;

      // Masih ada cicilan yang belum lunas
      if (tempo.installments.length > 0) {
        return false;
      }

      // Semua cicilan sudah lunas
      await tx.tempo.update({
        where: {
          id: params.id,
        },
        data: {
          status: TEMPO_STATUS_TYPE.PAID,
        },
      });

      return true;
    });
  }

  // check status overdue in isntallmenst by tempo id
  static async checkOverdueByTempoId(params: {
    id: number;
    tx?: Prisma.TransactionClient;
  }): Promise<number> {
    return await (params.tx ?? prisma).tempoInstallment.count({
      where: {
        tempoId: params.id,
        status: INSTALLMENT_STATUS_TYPE.OVERDUE,
      },
    });
  }

  // check all payment paid
  static async checkAllPaymentPaid(params: {
    id: number;
    tx?: Prisma.TransactionClient;
  }): Promise<boolean> {
    const result = await (params.tx ?? prisma).tempoInstallment.count({
      where: {
        tempoId: params.id,
        status: {
          in: [INSTALLMENT_STATUS_TYPE.UNPAID, INSTALLMENT_STATUS_TYPE.OVERDUE],
        },
      },
    });

    return result === 0;
  }
}
