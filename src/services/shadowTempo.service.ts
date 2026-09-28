import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  DataTempoForResponseType,
  ResponseTempoWithInstallment,
  ResponseTempoWithPelangganWithMetaType,
} from "../models/tempo.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { ResponseInstallmentType } from "../models/tempoInstallment.model";

export class ShadowTempoServices {
  static async findWithPelanggan(
    query: PaginationType & {
      status: TEMPO_STATUS_TYPE;
      shadowFeatureId: number;
    },
  ): Promise<ResponseTempoWithPelangganWithMetaType | null> {
    const {
      limit = 8,
      page = 1,
      search,
      sort,
      status,
      shadowFeatureId,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    // ============================================================
    // CONDITIONAL SHADOW TRANSACTION
    //
    // 1 ROW = 1 SHADOW TRANSAKSI TEMPO
    // ============================================================

    const conditional: Prisma.ShadowTransactionWhereInput = {
      shadowFeatureId,

      transaction: {
        metodePembayaran: PAYMENT_METHOD_TYPE.TEMPO,

        status: {
          notIn: [
            TRANSACTION_STATUS_TYPE.CANCELLED,
            TRANSACTION_STATUS_TYPE.DRAFT,
          ],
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
      },

      tempo: {
        ...(status && {
          status,
        }),
      },
    };

    // ============================================================
    // TOTAL DATA
    // ============================================================

    const totalData = await prisma.shadowTransaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ============================================================
    // GET SHADOW TRANSACTIONS
    // ============================================================

    const result = await prisma.shadowTransaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        transaction: {
          select: {
            pelanggan: {
              select: {
                id: true,
                nama: true,
                noWa: true,
              },
            },
          },
        },

        tempo: {
          select: {
            tempoId: true,

            status: true,

            shadowTotalTagihan: true,

            installments: {
              select: {
                status: true,

                shadowNominal: true,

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
    //
    // 1 SHADOW TRANSACTION = 1 DATA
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
        // HITUNG TAGIHAN BERDASARKAN SHADOW INSTALLMENT
        // ========================================================

        for (const installment of tempo.installments) {
          const nominal = Number(installment.shadowNominal);

          // ======================================================
          // TAGIHAN LUNAS
          // ======================================================

          if (installment.status === "PAID") {
            tagihanLunas += nominal;
          }

          // ======================================================
          // TAGIHAN BELUM LUNAS
          // ======================================================
          else if (
            installment.status === "UNPAID" ||
            installment.status === "OVERDUE"
          ) {
            tagihanBelumLunas += nominal;
          }

          // ======================================================
          // JATUH TEMPO TERDEKAT
          //
          // Hanya installment yang belum lunas.
          // ======================================================

          if (
            installment.status !== "PAID" &&
            (!jatuhTempoTerdekat || installment.jatuhTempo < jatuhTempoTerdekat)
          ) {
            jatuhTempoTerdekat = installment.jatuhTempo;
          }
        }

        // ========================================================
        // STATUS TEMPO
        // ========================================================

        const transactionStatus = tempo.status;

        // ========================================================
        // RESPONSE
        // ========================================================

        return {
          id: tempo.tempoId,

          pelanggan: {
            id: transaction.transaction.pelanggan.id,

            nama: transaction.transaction.pelanggan.nama,

            noWa: transaction.transaction.pelanggan.noWa,
          },

          totalTransaksiTempo: 1,

          tagihanBelumLunas,

          tagihanLunas,

          jatuhTempoTerdekat,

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

  static async findWithInstallmentsByTempoId(params: {
    tempoId: number;
    shadowFeatureId: number;
  }): Promise<ResponseTempoWithInstallment | null> {
    const result = await prisma.shadowTempo.findFirst({
      where: {
        tempoId: params.tempoId,

        shadowTransaction: {
          shadowFeatureId: params.shadowFeatureId,
        },
      },

      select: {
        id: true,

        shadowTotalTagihan: true,
        shadowUangMuka: true,

        jumlahCicilan: true,
        periode: true,
        status: true,
        createdAt: true,

        shadowTransaction: {
          select: {
            transactionId: true,
            shadowTotalDiskon: true,

            transaction: {
              select: {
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

            payments: {
              select: {
                id: true,
                metodePembayaran: true,
                jenis: true,

                shadowNominal: true,
                shadowDibayar: true,
                shadowKembalian: true,

                createdAt: true,
              },
            },
          },
        },

        installments: {
          select: {
            id: true,
            status: true,
            shadowNominal: true,
            jatuhTempo: true,
            cicilanKe: true,
            tanggalLunas: true,

            payments: {
              select: {
                id: true,
                shadowNominal: true,
                metodePembayaran: true,
                tanggalBayar: true,
                keterangan: true,
              },
            },
          },

          orderBy: {
            cicilanKe: "asc",
          },
        },
      },
    });

    if (!result) return null;

    // =========================================================
    // HITUNG TOTAL CICILAN
    // =========================================================

    let totalTagihanLunas = 0;
    let totalTagihanBelumLunas = 0;
    let sisaCicilanBelumSelesai = 0;

    const installments: ResponseInstallmentType[] = [];

    for (const installment of result.installments) {
      const nominal = Number(installment.shadowNominal);

      let totalDibayar = 0;

      for (const payment of installment.payments) {
        totalDibayar += Number(payment.shadowNominal);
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

    // =========================================================
    // PAYMENT TRANSACTION
    // =========================================================

    const paymentTransactions = result.shadowTransaction.payments.map(
      (item) => ({
        id: item.id,

        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

        jenis: item.jenis as TRANSACTION_PAYMENT_STATUS_TYPE,

        createdAt: item.createdAt,

        nominal: Number(item.shadowNominal),

        diBayar: Number(item.shadowDibayar ?? 0),

        kembalian: Number(item.shadowKembalian),
      }),
    );

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      transactionId: result.shadowTransaction.transactionId,

      jumlahCicilan: result.jumlahCicilan,

      pelanggan: result.shadowTransaction.transaction.pelanggan,

      diskon: Number(result.shadowTransaction.shadowTotalDiskon),

      periode: result.periode,

      sisaCicilanBelumSelesai,

      statusTempo: result.status as TEMPO_STATUS_TYPE,

      tanggalTransaksi: result.createdAt,

      nomorTransaksi: result.shadowTransaction.transaction.nomorTransaksi,

      uangMuka: Number(result.shadowUangMuka),

      totalTagihan: Number(result.shadowTotalTagihan),

      totalTagihanLunas,

      sisaTagihan: totalTagihanBelumLunas,

      installments,

      paymentTransactions,
    };
  }
}
