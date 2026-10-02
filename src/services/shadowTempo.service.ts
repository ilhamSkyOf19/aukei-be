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
import { hitungStatistikTempo } from "../utils/tempoStatistik";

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

        ...(status && {
          tempo: {
            status,
          },
        }),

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
    };

    const totalData = await prisma.shadowTransaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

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
        },
      },
    });

    if (!result) {
      return null;
    }

    const data: DataTempoForResponseType[] = result
      .filter(
        (
          item,
        ): item is typeof item & {
          transaction: typeof item.transaction & {
            tempo: NonNullable<typeof item.transaction.tempo>;
          };
        } => item.transaction.tempo !== null,
      )
      .map((item) => {
        const transaction = item.transaction;
        const tempo = transaction.tempo;

        const statistik = hitungStatistikTempo(
          tempo.installments.map((installment) => ({
            status: installment.status,
            nominal: Number(installment.nominal),
            jatuhTempo: installment.jatuhTempo,
          })),
        );

        return {
          id: tempo.id,

          pelanggan: {
            id: transaction.pelanggan.id,
            nama: transaction.pelanggan.nama,
            noWa: transaction.pelanggan.noWa,
          },

          totalTransaksiTempo: 1,

          tagihanBelumLunas: statistik.tagihanBelumLunas,

          tagihanLunas: statistik.tagihanLunas,

          jatuhTempoTerdekat: statistik.jatuhTempoTerdekat,

          status: tempo.status as TEMPO_STATUS_TYPE,
        };
      });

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
}
