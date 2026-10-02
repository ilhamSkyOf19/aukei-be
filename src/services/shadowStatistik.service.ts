import {
  ResponseChartMetodePembayaranType,
  ResponseChartType,
  ResponseDaftarLaporanProdukByKategoriType,
  ResponseDaftarLaporanProdukDetailByKategoriType,
  ResponseLaporanProdukByKategoriType,
  ResponseLaporanProdukDetailByKategoriType,
  ResponseRingkasanStatistikType,
  ResponseStatistikTopPelangganWithMetaType,
  ResponseStatistikTopProdukWithMetaType,
  ResponseStatistikType,
  ReturnStatistik,
} from "../models/statistik.model";
import { Prisma } from "../../generated/prisma/client";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  STATUS_INVENTORI_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import prisma from "../libs/prisma";
import { Decimal } from "@prisma/client/runtime/client";
import { ResponseStatistikTempo } from "../models/tempo.model";
import { getChartPeriods } from "../helpers/helpers";
import { PaginationType } from "../models/pagination.model";
import { generateImgUrl } from "../utils/utils";
import { StatistikServices } from "./statistik.service";
import { TempoServices } from "./tempo.service";

export class ShadowStatistikServices {
  // get shadow transaction
  static async getShadowTransactionIds(
    shadowFeatureId: number,
  ): Promise<number[]> {
    const shadowTransactions = await prisma.shadowTransaction.findMany({
      where: {
        shadowFeatureId,
      },

      select: {
        transactionId: true,
      },
    });

    const transactionIds = shadowTransactions.map((item) => item.transactionId);

    return transactionIds;
  }
  // tempo statistik
  static async tempoStatistik(params: {
    pelangganId?: number;
    shadowFeatureId: number;
  }): Promise<ResponseStatistikTempo> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(
        params.shadowFeatureId,
      );

    return TempoServices.getStatistikTempo({
      ...params,
      transactionIds,
    });
  }
  // statistik
  static async statistik(query: {
    shadowFeatureId: number;
    startDate?: string | Date;
    endDate?: string | Date;
  }): Promise<ResponseStatistikType | null> {
    const { shadowFeatureId, startDate, endDate } = query;

    const conditional: Prisma.TransactionWhereInput = {
      id: {
        in: await prisma.shadowTransaction
          .findMany({
            where: {
              shadowFeatureId,
            },

            select: {
              transactionId: true,
            },
          })
          .then((items) => items.map((item) => item.transactionId)),
      },

      ...(startDate || endDate
        ? {
            sortDate: {
              ...(startDate && {
                gte: startDate,
              }),

              ...(endDate && {
                lte: endDate,
              }),
            },
          }
        : {}),

      status: {
        in: [
          TRANSACTION_STATUS_TYPE.COMPLETED,
          TRANSACTION_STATUS_TYPE.BOOKING,
        ],
      },
    };

    return StatistikServices.getStatistikTransaction(conditional, {
      startDate,
      endDate,
    });
  }

  static async ringkasanStatistikTransaction(query: {
    shadowFeatureId: number;
    startDate?: string | Date;
    endDate?: string | Date;
    metodePembayaran?: PAYMENT_METHOD_TYPE;
    statusTempo?: TEMPO_STATUS_TYPE;
    statusTransaction?: TRANSACTION_STATUS_TYPE;
  }): Promise<ResponseRingkasanStatistikType | null> {
    const {
      shadowFeatureId,
      startDate,
      endDate,
      metodePembayaran,
      statusTempo,
      statusTransaction,
    } = query;

    // =========================================================
    // 1. Ambil transactionId yang masuk ke Shadow
    // =========================================================

    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    // Tidak ada transaksi di Shadow
    if (transactionIds.length === 0) {
      return {
        totalTransaksi: 0,
        totalOmzet: 0,
        totalModal: 0,
        totalLaba: 0,
        totalUangDiterima: 0,
        totalUangKembalian: 0,
        totalKasMasuk: 0,
        totalPiutangTempo:
          metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO || !metodePembayaran
            ? 0
            : undefined,
        totalPiutangKasMasuk: 0,
        totalProdukTerjual: 0,
        totalItemTerjual: 0,
        totalRataRataTransaksi: 0,
        totalBookingBelumTerbayar: 0,
        totalBookingTerbayar: 0,
        totalNilaiBooking: 0,
        totalTransaksiBooking: 0,
      };
    }

    // =========================================================
    // 2. Build filter Transaction
    // =========================================================

    const andConditions: Prisma.TransactionWhereInput[] = [];

    // HANYA transaksi yang terdaftar di Shadow
    andConditions.push({
      id: {
        in: transactionIds,
      },
    });

    // Filter metode pembayaran
    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    // Filter status tempo
    if (statusTempo) {
      andConditions.push({
        tempo: {
          status: statusTempo,
        },
      });
    }

    // =========================================================
    // 3. Filter tanggal
    // =========================================================

    if (startDate || endDate) {
      const dateCondition: Prisma.DateTimeFilter = {};

      if (startDate) {
        dateCondition.gte = new Date(startDate);
      }

      if (endDate) {
        dateCondition.lte = new Date(endDate);
      }

      if (statusTransaction === TRANSACTION_STATUS_TYPE.BOOKING) {
        andConditions.push({
          status: TRANSACTION_STATUS_TYPE.BOOKING,
        });

        andConditions.push({
          createdAt: dateCondition,
        });
      } else if (statusTransaction) {
        andConditions.push({
          status: statusTransaction,
        });

        andConditions.push({
          completedAt: dateCondition,
        });
      } else {
        andConditions.push({
          OR: [
            {
              status: TRANSACTION_STATUS_TYPE.BOOKING,
              createdAt: dateCondition,
            },
            {
              status: {
                not: TRANSACTION_STATUS_TYPE.BOOKING,
              },
              completedAt: dateCondition,
            },
          ],
        });
      }
    } else if (statusTransaction) {
      andConditions.push({
        status: statusTransaction,
      });
    }

    const conditional: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    // =========================================================
    // 4. Gunakan engine statistik yang sama dengan Original
    // =========================================================

    return StatistikServices.getRingkasanStatistikTransaction(conditional, {
      metodePembayaran,
    });
  }

  // chert omzet
  static async chartShadowOmzet(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartOmzet({
      transactionIds,
      startDate,
      endDate,
    });
  }

  // chart kas masuk
  static async chartShadowKasMasuk(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartKasMasuk({
      transactionIds,
      startDate,
      endDate,
    });
  }

  // chart modal
  static async chartShadowModal(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartModal({
      transactionIds,
      startDate,
      endDate,
    });
  }

  // chart laba
  static async chartShadowLaba(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartLaba({
      transactionIds,
      startDate,
      endDate,
    });
  }

  // shadow produk
  static async chartShadowProduk(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartProduk({
      transactionIds,
      startDate,
      endDate,
    });
  }

  // shadow item
  static async chartShadowItem(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartItem({
      transactionIds,
      startDate,
      endDate,
    });
  }

  // metode pembayaran
  static async chartShadowMetodePembayaran(
    shadowFeatureId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartMetodePembayaranType[] | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getChartMetodePembayaran({
      transactionIds,
      startDate,
      endDate,
    });
  }

  static async statistikShadowTopPelanggan(
    shadowFeatureId: number,
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      sortTotalTransaksi?: "desc" | "asc";
      sortTotalNilaiTransaksi?: "desc" | "asc";
    },
    noLimit?: boolean,
  ): Promise<ResponseStatistikTopPelangganWithMetaType | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getStatistikTopPelanggan({
      query,
      noLimit,
      transactionIds,
    });
  }

  static async statistikShadowTopProduk(
    shadowFeatureId: number,
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      kategori?: number;
      sortQty?: "desc" | "asc";
      sortOmzet?: "desc" | "asc";
    },
    noLimit?: boolean,
  ): Promise<ResponseStatistikTopProdukWithMetaType | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getStatistikTopProduk({
      query,
      noLimit,
      transactionIds,
    });
  }

  // =========================================================
  // SHADOW - LAPORAN PENJUALAN PRODUK
  // =========================================================

  static async laporanShadowPenjualanProduk(
    shadowFeatureId: number,
    query: {
      startDate?: string | Date;
      endDate?: string | Date;
      sortQty?: "asc" | "desc";
      sortOmzet?: "asc" | "desc";
      sortLaba?: "asc" | "desc";
    },
  ): Promise<ResponseLaporanProdukByKategoriType | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getLaporanPenjualanProduk({
      ...query,
      transactionIds,
    });
  }

  // =========================================================
  // SHADOW - DAFTAR LAPORAN PENJUALAN PRODUK BY KATEGORI
  // =========================================================

  static async laporanShadowPenjualanProdukByKategori(
    shadowFeatureId: number,
    params: {
      kategoriId: number;
      startDate?: string | Date;
      endDate?: string | Date;
      sortQty?: "asc" | "desc";
      sortOmzet?: "asc" | "desc";
      sortLaba?: "asc" | "desc";
    },
  ): Promise<ResponseDaftarLaporanProdukByKategoriType | null> {
    const transactionIds =
      await ShadowStatistikServices.getShadowTransactionIds(shadowFeatureId);

    return StatistikServices.getLaporanPenjualanProdukByKategori({
      ...params,
      transactionIds,
    });
  }
}
