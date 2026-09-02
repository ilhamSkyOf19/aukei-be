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
  // create
  static async create(
    data: CreateTempoForServiceType,
  ): Promise<ResponseTempoType | null> {
    const {
      installments,
      periode,
      jumlahCicilan,
      uangMuka,
      transactionId,
      totalTagihan,
      paymentUangMuka,
      kasirId,
    } = data;

    // ==========================================
    // STATUS TEMPO
    // ==========================================

    const status: TEMPO_STATUS_TYPE = installments.some(
      (item) => item.status === INSTALLMENT_STATUS_TYPE.OVERDUE,
    )
      ? TEMPO_STATUS_TYPE.OVERDUE
      : TEMPO_STATUS_TYPE.UNPAID;

    const result = await prisma.$transaction(async (tx) => {
      // ==========================================
      // CARI TEMPO LAMA
      // ==========================================

      const existingTempo = await tx.tempo.findUnique({
        where: {
          transactionId,
        },

        select: {
          id: true,
        },
      });

      // ==========================================
      // UPDATE INSTALLMENT LAMA
      // ==========================================
      //
      // Jika Tempo sudah ada, installment lama
      // dihapus lalu dibuat ulang.
      //
      // Tempo utama tetap menggunakan record yang sama.
      //

      if (existingTempo) {
        const existingInstallments = await tx.tempoInstallment.findMany({
          where: {
            tempoId: existingTempo.id,
          },

          select: {
            id: true,
          },
        });

        const installmentIds = existingInstallments.map((item) => item.id);

        // ------------------------------------------
        // HAPUS PAYMENT INSTALLMENT
        // ------------------------------------------

        if (installmentIds.length > 0) {
          await tx.tempoPayment.deleteMany({
            where: {
              tempoInstallmentId: {
                in: installmentIds,
              },
            },
          });
        }

        // ------------------------------------------
        // HAPUS INSTALLMENT
        // ------------------------------------------

        await tx.tempoInstallment.deleteMany({
          where: {
            tempoId: existingTempo.id,
          },
        });
      }

      // ==========================================
      // UPSERT TEMPO
      // ==========================================

      const tempo = await tx.tempo.upsert({
        where: {
          transactionId,
        },

        create: {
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

        update: {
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

        // ========================================
        // SELECT RESPONSE
        // ========================================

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

      // ==========================================
      // UPSERT PAYMENT UANG MUKA
      // ==========================================

      if (paymentUangMuka) {
        const nominal = paymentUangMuka.dibayar - paymentUangMuka.kembalian;

        // ----------------------------------------
        // CARI PAYMENT TEMPO DP
        // ----------------------------------------

        const existingPayment = await tx.transactionPayment.findFirst({
          where: {
            transactionId,

            jenis: TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP,
          },

          select: {
            id: true,
          },
        });

        // ----------------------------------------
        // UPDATE PAYMENT
        // ----------------------------------------

        if (existingPayment) {
          await tx.transactionPayment.update({
            where: {
              id: existingPayment.id,
            },

            data: {
              kasirId: kasirId ?? 0,

              metodePembayaran: paymentUangMuka.metodePaymentUangMuka,

              dibayar: paymentUangMuka.dibayar,

              kembalian: paymentUangMuka.kembalian,

              nominal,

              keterangan: "Uang Muka",
            },
          });
        }

        // ----------------------------------------
        // CREATE PAYMENT
        // ----------------------------------------
        else {
          await tx.transactionPayment.create({
            data: {
              transactionId,

              kasirId: kasirId ?? 0,

              metodePembayaran: paymentUangMuka.metodePaymentUangMuka,

              dibayar: paymentUangMuka.dibayar,

              kembalian: paymentUangMuka.kembalian,

              nominal,

              jenis: TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP,

              keterangan: "Uang Muka",
            },
          });
        }
      }

      return tempo;
    });

    // ==========================================
    // MAPPING RESPONSE
    // ==========================================

    return {
      id: result.id,

      transactionId: result.transactionId,

      totalTagihan: Number(result.totalTagihan),

      periode: result.periode,

      jumlahCicilan: result.jumlahCicilan,

      uangMuka: result.uangMuka !== null ? Number(result.uangMuka) : null,

      status: result.status as TEMPO_STATUS_TYPE,

      installments: result.installments.map((item) => ({
        id: item.id,

        cicilanKe: item.cicilanKe,

        jatuhTempo: item.jatuhTempo,

        nominal: Number(item.nominal),

        status: item.status as INSTALLMENT_STATUS_TYPE,

        tanggalLunas: item.tanggalLunas,

        createdAt: item.createdAt,

        updatedAt: item.updatedAt,

        payments: item.tempoPayments.map((payment) => ({
          id: payment.id,

          nominal: Number(payment.nominal),

          tanggalBayar: payment.tanggalBayar,

          keterangan: payment.keterangan,

          createdAt: payment.createdAt,

          updatedAt: payment.updatedAt,

          kasir: {
            id: payment.kasir.id,

            nama: payment.kasir.nama,
          },
        })),
      })),

      createdAt: result.createdAt,

      updatedAt: result.updatedAt,
    };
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
    const { limit = 8, page = 1, search, sort, status } = query;

    const currentPage = page < 1 ? 1 : page;

    // ============================================================
    // CONDITIONAL TRANSACTION
    // 1 ROW = 1 TRANSAKSI TEMPO
    // ============================================================
    const conditional: Prisma.TransactionWhereInput = {
      metodePembayaran: PAYMENT_METHOD_TYPE.TEMPO,

      status: {
        notIn: [
          TRANSACTION_STATUS_TYPE.CANCELLED,
          TRANSACTION_STATUS_TYPE.DRAFT,
        ],
      },

      tempo: {
        ...(status && {
          status,
        }),
      },

      ...(search && {
        pelanggan: {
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
        },
      }),
    };

    // ============================================================
    // TOTAL DATA
    // ============================================================
    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ============================================================
    // GET TRANSACTIONS
    // ============================================================
    const result = await prisma.transaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
          },
        },

        tempo: {
          select: {
            id: true,
            status: true,

            totalTagihan: true,

            installments: {
              select: {
                status: true,
                nominal: true,
                jatuhTempo: true,
              },

              orderBy: {
                jatuhTempo: "asc",
              },
            },
          },
        },
      },
    });

    // ============================================================
    // CHECK RESULT
    // ============================================================
    if (!result) return null;

    // ============================================================
    // MAPPING
    // 1 TRANSACTION = 1 DATA
    // ============================================================
    const data: DataTempoForResponseType[] = result
      .filter(
        (
          transaction,
        ): transaction is typeof transaction & {
          tempo: NonNullable<typeof transaction.tempo>;
        } => transaction.tempo !== null,
      )
      .map((transaction) => {
        const tempo = transaction.tempo;

        let tagihanBelumLunas = 0;
        let tagihanLunas = 0;

        let jatuhTempoTerdekat: Date | undefined;

        // ========================================================
        // HITUNG TAGIHAN BERDASARKAN INSTALLMENT
        // ========================================================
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

          // Ambil jatuh tempo terdekat yang belum lunas
          if (
            installment.status !== "PAID" &&
            (!jatuhTempoTerdekat || installment.jatuhTempo < jatuhTempoTerdekat)
          ) {
            jatuhTempoTerdekat = installment.jatuhTempo;
          }
        }

        // ========================================================
        // STATUS TRANSAKSI INI
        // ========================================================
        const transactionStatus = tempo.status;

        // ========================================================
        // RESPONSE
        // ========================================================
        return {
          id: transaction.tempo.id,

          pelanggan: {
            id: transaction.pelanggan.id,
            nama: transaction.pelanggan.nama,
            noWa: transaction.pelanggan.noWa,
          },

          totalTransaksiTempo: 1,

          tagihanBelumLunas,

          tagihanLunas,

          jatuhTempoTerdekat,

          // Prisma's TempoStatus and the response model use equivalent values
          // but are distinct TypeScript enum types.
          status: transactionStatus as TEMPO_STATUS_TYPE,
        };
      });

    // ============================================================
    // RETURN
    // ============================================================
    return {
      data,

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
            totalDiskon: true,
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
      diskon: Number(result.transaction.totalDiskon),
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
