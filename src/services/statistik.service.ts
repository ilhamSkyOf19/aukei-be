import prisma from "../libs/prisma";
import {
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  STATUS_INVENTORI_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { Prisma } from "../../generated/prisma/client";
import { getChartPeriods } from "../helpers/helpers";
import {
  PAYMENT_METHODS,
  ResponseChartMetodePembayaranType,
  ResponseChartType,
  ResponseDaftarLaporanProdukByKategoriType,
  ResponseDaftarLaporanProdukDetailByKategoriType,
  ResponseLaporanProdukByKategoriType,
  ResponseLaporanProdukDetailByKategoriType,
  ResponseRingkasanStatistikType,
  ResponseStatistikKategoriStokType,
  ResponseStatistikPantauanStokType,
  ResponseStatistikStokDetailKategoriType,
  ResponseStatistikStokDetailProdukType,
  ResponseStatistikStokModalType,
  ResponseStatistikTopPelangganWithMetaType,
  ResponseStatistikTopProdukWithMetaType,
  ResponseStatistikType,
  IReturnStatistikType,
} from "../models/statistik.model";
import { PaginationType } from "../models/pagination.model";
import { generateImgUrl } from "../utils/utils";
import { Decimal } from "@prisma/client/runtime/client";

// =========================================================
// TYPE RETURN
// =========================================================

type ReturnDetailStatistic = {
  quantityReturn: number;
  totalRefundDetail: number;
};

type ReturnStatistic = {
  totalRefund: number;
  totalRefundDetailAll: number;
  details: Map<number, ReturnDetailStatistic>;
};

export class StatistikServices {
  static async getStatistikTransaction(
    conditional: Prisma.TransactionWhereInput,
    params: {
      startDate?: string | Date;
      endDate?: string | Date;
    },
  ): Promise<ResponseStatistikType | null> {
    const { startDate, endDate } = params;

    const result = await prisma.transaction.findMany({
      where: conditional,

      select: {
        id: true,
        totalItem: true,
        totalBayar: true,
        metodePembayaran: true,
        status: true,
        ongkir: true,
        totalDiskon: true,

        details: {
          select: {
            id: true,
            produkId: true,
            quantity: true,
            hpp: true,
          },
        },

        tempo: {
          select: {
            installments: {
              select: {
                tempoPayments: {
                  select: {
                    nominal: true,
                  },
                },
              },
            },
          },
        },

        transactionPayments: {
          select: {
            nominal: true,
          },
        },
      },
    });

    // ============================================================
    // TRANSACTION IDS
    // ============================================================

    const transactionIds = result.map((transaction) => transaction.id);

    // ============================================================
    // RETURN APPROVED
    // ============================================================

    const resultReturn =
      transactionIds.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: transactionIds,
              },
            },

            select: {
              id: true,
              transactionId: true,
              totalRefundAll: true,

              details: {
                select: {
                  transactionDetailId: true,
                  quantityReturn: true,
                },
              },
            },
          })
        : [];

    // ============================================================
    // BARANG KELUAR
    // ============================================================

    const resultBarangKeluar = await prisma.barangKeluar.findMany({
      where: {
        ...(startDate || endDate
          ? {
              tanggalKeluar: {
                ...(startDate && {
                  gte: startDate,
                }),

                ...(endDate && {
                  lte: endDate,
                }),
              },
            }
          : {}),

        status: STATUS_INVENTORI_TYPE.POSTED,
      },

      select: {
        totalNilai: true,

        detailBarangKeluars: {
          select: {
            jumlahStok: true,
          },
        },

        jenisKeluar: {
          select: {
            nama: true,
          },
        },
      },
    });

    // ============================================================
    // PAYMENT HELPER
    // ============================================================

    const hitungTransactionPayment = (
      payments: {
        nominal: Decimal;
      }[],
    ): number => {
      let total = 0;

      for (const payment of payments) {
        total += Number(payment.nominal);
      }

      return total;
    };

    const hitungTempoPayment = (
      tempo: {
        installments: {
          tempoPayments: {
            nominal: Decimal;
          }[];
        }[];
      } | null,
    ): number => {
      if (!tempo) {
        return 0;
      }

      let total = 0;

      for (const installment of tempo.installments) {
        for (const payment of installment.tempoPayments) {
          total += Number(payment.nominal);
        }
      }

      return total;
    };

    // ============================================================
    // RETURN AGGREGATION
    // ============================================================

    const returnByTransaction = new Map<number, IReturnStatistikType>();

    let totalRefund = 0;
    let totalItemDiretur = 0;

    for (const retur of resultReturn) {
      const refund = Number(retur.totalRefundAll);

      const existing = returnByTransaction.get(retur.transactionId);

      const returnStatistic = existing ?? {
        totalRefund: 0,
        totalItemReturn: 0,
        details: new Map<number, number>(),
      };

      returnStatistic.totalRefund += refund;

      totalRefund += refund;

      for (const detail of retur.details) {
        const quantityReturn = detail.quantityReturn;

        returnStatistic.totalItemReturn += quantityReturn;

        totalItemDiretur += quantityReturn;

        returnStatistic.details.set(
          detail.transactionDetailId,
          (returnStatistic.details.get(detail.transactionDetailId) ?? 0) +
            quantityReturn,
        );
      }

      returnByTransaction.set(retur.transactionId, returnStatistic);
    }

    // ============================================================
    // FINANCIAL
    // ============================================================

    let totalKasMasuk = 0;

    let totalTransaksiSelesai = 0;
    let totalOmzetSelesai = 0;
    let totalModalSelesai = 0;
    let totalItemTerjual = 0;

    const produkIdsSelesaiSet = new Set<number>();

    // ============================================================
    // BOOKING
    // ============================================================

    let totalBookingAktif = 0;
    let totalPotensiOmzetBooking = 0;
    let totalDpBooking = 0;
    let totalSisaTagihanBooking = 0;
    let totalItemBooking = 0;
    let totalOngkir = 0;

    let totalDiskon = 0;

    const produkIdsBookingSet = new Set<number>();

    // ============================================================
    // PIUTANG
    // ============================================================

    let totalPiutang = 0;

    // ============================================================
    // TRANSACTION AGGREGATION
    // ============================================================

    for (const trx of result) {
      const totalBayar = Number(trx.totalBayar);

      totalDiskon += Number(trx.totalDiskon);

      const transactionPaymentSum = hitungTransactionPayment(
        trx.transactionPayments,
      );

      const tempoPaymentSum = hitungTempoPayment(trx.tempo);

      const totalPembayaran = transactionPaymentSum + tempoPaymentSum;

      totalKasMasuk += totalPembayaran;

      // ==========================================================
      // COMPLETED
      // ==========================================================

      if (trx.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        totalTransaksiSelesai += 1;

        const retur = returnByTransaction.get(trx.id);

        const totalRefundRetur = retur?.totalRefund ?? 0;

        const totalItemReturn = retur?.totalItemReturn ?? 0;

        const ongkir = Number(trx.ongkir ?? 0);

        totalOngkir += ongkir;

        const omzetNet = Math.max(totalBayar - totalRefundRetur - ongkir, 0);

        totalOmzetSelesai += omzetNet;

        const totalItemNet = Math.max(trx.totalItem - totalItemReturn, 0);

        totalItemTerjual += totalItemNet;

        for (const detail of trx.details) {
          const quantityReturn = retur?.details.get(detail.id) ?? 0;

          const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

          if (quantityNet > 0) {
            produkIdsSelesaiSet.add(detail.produkId);
          }

          const hpp = Number(detail.hpp ?? 0);

          const hppNet =
            detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

          totalModalSelesai += hppNet;
        }
      }

      // ==========================================================
      // BOOKING
      // ==========================================================
      else if (trx.status === TRANSACTION_STATUS_TYPE.BOOKING) {
        totalBookingAktif += 1;

        totalPotensiOmzetBooking += totalBayar;

        totalDpBooking += transactionPaymentSum;

        totalSisaTagihanBooking += Math.max(
          totalBayar - transactionPaymentSum,
          0,
        );

        totalItemBooking += trx.totalItem;

        for (const detail of trx.details) {
          produkIdsBookingSet.add(detail.produkId);
        }
      }

      // ==========================================================
      // TEMPO PIUTANG
      // ==========================================================

      if (trx.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        const totalTagihanBersih = Math.max(totalBayar, 0);

        totalPiutang += Math.max(totalTagihanBersih - totalPembayaran, 0);
      }
    }

    // ============================================================
    // PRODUCT
    // ============================================================

    const totalProdukTerjual = produkIdsSelesaiSet.size;

    const totalProdukBooking = produkIdsBookingSet.size;

    // ============================================================
    // AVERAGE TRANSACTION
    // ============================================================

    const rataRataTransaksiSelesai =
      totalTransaksiSelesai > 0 ? totalOmzetSelesai / totalTransaksiSelesai : 0;

    // ============================================================
    // NET CASH IN
    // ============================================================

    const totalKasMasukBersih = totalKasMasuk - totalRefund;

    // ============================================================
    // BARANG KELUAR
    // ============================================================

    let totalKerugianBarangKeluar = 0;

    let totalBarangRusak = 0;
    let totalBarangHilang = 0;

    for (const barang of resultBarangKeluar) {
      totalKerugianBarangKeluar += Number(barang.totalNilai);

      const namaJenis = barang.jenisKeluar.nama.toLowerCase();

      if (namaJenis === "rusak") {
        totalBarangRusak += barang.detailBarangKeluars.reduce(
          (prev, curr) => prev + curr.jumlahStok,
          0,
        );
      } else if (namaJenis === "hilang") {
        totalBarangHilang += barang.detailBarangKeluars.reduce(
          (prev, curr) => prev + curr.jumlahStok,
          0,
        );
      }
    }

    // ============================================================
    // TOTAL KERUGIAN
    // ============================================================

    const totalKerugian = totalKerugianBarangKeluar;

    // ============================================================
    // LABA
    // ============================================================

    const totalLabaKotorSelesai = totalOmzetSelesai - totalModalSelesai;

    const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;

    // ============================================================
    // RESPONSE
    // ============================================================

    return {
      totalOngkir,

      totalKasMasuk: totalKasMasukBersih,

      totalTransaksiSelesai,

      totalOmzetSelesai,

      rataRataTransaksiSelesai,

      totalModalSelesai,

      totalLabaSelesai,

      totalPiutang,

      totalProdukTerjual,

      totalItemTerjual,

      totalBookingAktif,

      totalPotensiOmzetBooking,

      totalDpBooking,

      totalSisaTagihanBooking,

      totalProdukBooking,

      totalItemBooking,

      totalKerugian,

      totalBarangRusak,

      totalBarangHilang,

      totalRefund,

      totalItemDiretur,

      totalDiskon,
    };
  }

  // get ringkasan statistik
  static async getRingkasanStatistikTransaction(
    conditional: Prisma.TransactionWhereInput,
    params: {
      metodePembayaran?: PAYMENT_METHOD_TYPE;
      startDate?: string | Date;
      endDate?: string | Date;
    },
  ): Promise<ResponseRingkasanStatistikType | null> {
    const { metodePembayaran } = params;

    // =========================================================
    // TRANSACTION
    // =========================================================

    const result = await prisma.transaction.findMany({
      where: conditional,

      select: {
        id: true,

        nomorTransaksi: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
          },
        },

        completedAt: true,

        totalItem: true,

        totalBayar: true,

        diBayar: true,

        kembalian: true,

        metodePembayaran: true,

        status: true,

        details: {
          select: {
            id: true,
            produkId: true,
            quantity: true,
            hpp: true,
            subtotal: true,
          },
        },

        tempo: {
          select: {
            status: true,
          },
        },
      },
    });

    // =========================================================
    // RETURN APPROVED
    // =========================================================

    const transactionIds = result.map((transaction) => transaction.id);

    const resultReturn =
      transactionIds.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: transactionIds,
              },
            },

            select: {
              transactionId: true,

              totalRefundAll: true,

              details: {
                select: {
                  transactionDetailId: true,
                  quantityReturn: true,
                },
              },
            },
          })
        : [];

    // =========================================================
    // RETURN AGGREGATION
    // =========================================================

    type ReturnStatistic = {
      totalRefund: number;
      totalItemReturn: number;
      details: Map<number, number>;
    };

    const returnByTransaction = new Map<number, ReturnStatistic>();

    for (const retur of resultReturn) {
      const existing = returnByTransaction.get(retur.transactionId);

      const statistic = existing ?? {
        totalRefund: 0,
        totalItemReturn: 0,
        details: new Map<number, number>(),
      };

      statistic.totalRefund += Number(retur.totalRefundAll);

      for (const detail of retur.details) {
        statistic.totalItemReturn += detail.quantityReturn;

        statistic.details.set(
          detail.transactionDetailId,
          (statistic.details.get(detail.transactionDetailId) ?? 0) +
            detail.quantityReturn,
        );
      }

      returnByTransaction.set(retur.transactionId, statistic);
    }

    // =========================================================
    // TOTAL TRANSAKSI
    // =========================================================

    const totalTransaksi = result.length;

    // =========================================================
    // STATISTIK
    // =========================================================

    let totalUangDiterima = 0;
    let totalUangKembalian = 0;
    let totalKasMasuk = 0;

    let totalOmzet = 0;
    let totalModal = 0;

    let totalPiutangTempo = 0;

    let totalNilaiBooking = 0;
    let totalBookingTerbayar = 0;
    let totalTransaksiBooking = 0;

    let totalItemTerjual = 0;

    const produkIds = new Set<number>();

    // =========================================================
    // SINGLE PASS
    // =========================================================

    for (const transaction of result) {
      const totalBayar = Number(transaction.totalBayar);

      const diBayar = Number(transaction.diBayar);

      const kembalian = Number(transaction.kembalian);

      const kasMasuk = Math.max(diBayar - kembalian, 0);

      // =======================================================
      // RETURN
      // =======================================================

      const retur = returnByTransaction.get(transaction.id);

      const totalRefundRetur =
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED
          ? (retur?.totalRefund ?? 0)
          : 0;

      const totalItemReturn =
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED
          ? (retur?.totalItemReturn ?? 0)
          : 0;

      // =======================================================
      // KEUANGAN
      // =======================================================

      totalUangDiterima += diBayar;

      totalUangKembalian += kembalian;

      totalKasMasuk += kasMasuk;

      // =======================================================
      // COMPLETED
      // =======================================================

      if (transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        // -----------------------------------------------------
        // OMZET BERSIH
        // -----------------------------------------------------

        const omzetNet = Math.max(totalBayar - totalRefundRetur, 0);

        totalOmzet += omzetNet;

        // -----------------------------------------------------
        // ITEM TERJUAL BERSIH
        // -----------------------------------------------------

        const totalItemNet = Math.max(
          transaction.totalItem - totalItemReturn,
          0,
        );

        totalItemTerjual += totalItemNet;

        // -----------------------------------------------------
        // DETAIL
        // -----------------------------------------------------

        for (const detail of transaction.details) {
          const quantityReturn = retur?.details.get(detail.id) ?? 0;

          const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

          // ---------------------------------------------------
          // PRODUK TERJUAL
          // ---------------------------------------------------

          if (quantityNet > 0) {
            produkIds.add(detail.produkId);
          }

          // ---------------------------------------------------
          // HPP NET
          // ---------------------------------------------------

          const hpp = Number(detail.hpp ?? 0);

          const hppNet =
            detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

          totalModal += hppNet;
        }
      }

      // =======================================================
      // BOOKING
      // =======================================================

      if (transaction.status === TRANSACTION_STATUS_TYPE.BOOKING) {
        totalTransaksiBooking++;

        totalNilaiBooking += totalBayar;

        totalBookingTerbayar += kasMasuk;
      }

      // =======================================================
      // PIUTANG TEMPO
      // =======================================================

      if (
        transaction.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO &&
        (transaction.tempo?.status === TEMPO_STATUS_TYPE.UNPAID ||
          transaction.tempo?.status === TEMPO_STATUS_TYPE.OVERDUE ||
          transaction.tempo?.status === TEMPO_STATUS_TYPE.PARTIAL)
      ) {
        const totalTagihanBersih = Math.max(totalBayar - totalRefundRetur, 0);

        totalPiutangTempo += Math.max(totalTagihanBersih - kasMasuk, 0);
      }
    }

    // =========================================================
    // PRODUK
    // =========================================================

    const totalProdukTerjual = produkIds.size;

    // =========================================================
    // BOOKING BELUM TERBAYAR
    // =========================================================

    const totalBookingBelumTerbayar = Math.max(
      totalNilaiBooking - totalBookingTerbayar,
      0,
    );

    // =========================================================
    // RATA-RATA TRANSAKSI
    // =========================================================

    const totalRataRataTransaksi =
      totalTransaksi > 0 ? totalOmzet / totalTransaksi : 0;

    // =========================================================
    // PIUTANG KAS MASUK
    // =========================================================

    const totalPiutangKasMasuk = Math.max(totalOmzet - totalKasMasuk, 0);

    // =========================================================
    // TOTAL KERUGIAN STOCK OPNAME
    // =========================================================

    let totalKerugian = 0;

    // =========================================================
    // LABA
    // =========================================================

    const totalLabaKotor = totalOmzet - totalModal;

    const totalLaba = totalLabaKotor - totalKerugian;

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      totalTransaksi,

      totalOmzet,

      totalModal,

      totalLaba,

      totalUangDiterima,

      totalUangKembalian,

      totalKasMasuk,

      totalPiutangTempo:
        metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO || !metodePembayaran
          ? totalPiutangTempo
          : undefined,

      totalPiutangKasMasuk,

      totalProdukTerjual,

      totalItemTerjual,

      totalRataRataTransaksi,

      totalBookingBelumTerbayar,

      totalBookingTerbayar,

      totalNilaiBooking,

      totalTransaksiBooking,
    };
  }

  // get chart omzet
  static async getChartOmzet(params: {
    transactionIds?: number[];
    startDate: Date;
    endDate: Date;
  }): Promise<ResponseChartType[] | null> {
    const { transactionIds, startDate, endDate } = params;

    const periods = getChartPeriods(startDate, endDate);

    // Jika transactionIds diberikan tetapi kosong,
    // berarti tidak ada transaksi yang perlu dihitung.
    if (transactionIds !== undefined && transactionIds.length === 0) {
      return periods.map((period) => ({
        date: period.date,
        value: 0,
      }));
    }

    // =====================================================
    // TRANSACTION
    // =====================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        completedAt: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        id: true,
        totalBayar: true,
        ongkir: true,
        completedAt: true,
      },
    });

    // =====================================================
    // RETURN APPROVED
    // =====================================================

    const transactionIdsForPeriod = transactions.map(
      (transaction) => transaction.id,
    );

    const returns =
      transactionIdsForPeriod.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: transactionIdsForPeriod,
              },
            },

            select: {
              transactionId: true,
              totalRefundAll: true,
            },
          })
        : [];

    // =====================================================
    // TOTAL REFUND PER TRANSACTION
    // =====================================================

    const refundByTransaction = new Map<number, number>();

    for (const retur of returns) {
      refundByTransaction.set(
        retur.transactionId,
        (refundByTransaction.get(retur.transactionId) ?? 0) +
          Number(retur.totalRefundAll),
      );
    }

    // =====================================================
    // HITUNG PER PERIOD
    // =====================================================

    const result = periods.map((period) => {
      let totalOmzet = 0;

      for (const transaction of transactions) {
        if (!transaction.completedAt) continue;

        if (
          transaction.completedAt < period.startDate ||
          transaction.completedAt > period.endDate
        ) {
          continue;
        }

        const totalRefund = refundByTransaction.get(transaction.id) ?? 0;

        const totalOngkir = Number(transaction.ongkir);

        const omzetNet = Math.max(
          Number(transaction.totalBayar) - totalRefund - totalOngkir,
          0,
        );

        totalOmzet += omzetNet;
      }

      return {
        date: period.date,
        value: totalOmzet,
      };
    });

    return result;
  }

  static async getChartKasMasuk(params: {
    startDate: Date;
    endDate: Date;
    transactionIds?: number[];
  }): Promise<ResponseChartType[] | null> {
    const { startDate, endDate, transactionIds } = params;

    const periods = getChartPeriods(startDate, endDate);

    // =====================================================
    // SHADOW TIDAK MEMILIKI TRANSAKSI
    // =====================================================

    if (transactionIds !== undefined && transactionIds.length === 0) {
      return periods.map((period) => ({
        date: period.date,
        value: 0,
      }));
    }

    // =====================================================
    // AMBIL SEMUA TRANSAKSI DALAM 1 QUERY
    // =====================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: {
          in: [
            TRANSACTION_STATUS_TYPE.COMPLETED,
            TRANSACTION_STATUS_TYPE.BOOKING,
          ],
        },

        sortDate: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        id: true,
        sortDate: true,

        // Payment transaksi langsung
        transactionPayments: {
          select: {
            nominal: true,
          },
        },

        // Payment tempo
        tempo: {
          select: {
            installments: {
              select: {
                tempoPayments: {
                  select: {
                    nominal: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // =====================================================
    // AMBIL SEMUA RETURN DALAM 1 QUERY
    // =====================================================

    const transactionIdsForReturn = transactions.map(
      (transaction) => transaction.id,
    );

    const returns =
      transactionIdsForReturn.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: transactionIdsForReturn,
              },
            },

            select: {
              transactionId: true,
              totalRefundAll: true,
            },
          })
        : [];

    // =====================================================
    // MAP REFUND PER TRANSAKSI
    // =====================================================

    const refundByTransaction = new Map<number, number>();

    for (const retur of returns) {
      const currentRefund = refundByTransaction.get(retur.transactionId) ?? 0;

      refundByTransaction.set(
        retur.transactionId,
        currentRefund + Number(retur.totalRefundAll),
      );
    }

    // =====================================================
    // HITUNG KAS MASUK PER PERIODE
    // =====================================================

    const result = periods.map((period) => {
      let totalKasMasuk = 0;

      for (const transaction of transactions) {
        if (!transaction.sortDate) continue;

        // Hanya transaksi yang masuk periode ini
        if (
          transaction.sortDate < period.startDate ||
          transaction.sortDate > period.endDate
        ) {
          continue;
        }

        // -------------------------------------------------
        // TRANSACTION PAYMENT
        // -------------------------------------------------

        const totalTransactionPayment = transaction.transactionPayments.reduce(
          (paymentTotal, payment) => paymentTotal + Number(payment.nominal),
          0,
        );

        // -------------------------------------------------
        // TEMPO PAYMENT
        // -------------------------------------------------

        const totalTempoPayment =
          transaction.tempo?.installments.reduce(
            (installmentTotal, installment) =>
              installmentTotal +
              installment.tempoPayments.reduce(
                (paymentTotal, payment) =>
                  paymentTotal + Number(payment.nominal),
                0,
              ),
            0,
          ) ?? 0;

        // -------------------------------------------------
        // TOTAL PEMBAYARAN
        // -------------------------------------------------

        const totalPembayaran = totalTransactionPayment + totalTempoPayment;

        // -------------------------------------------------
        // REFUND
        // -------------------------------------------------

        const totalRefund = refundByTransaction.get(transaction.id) ?? 0;

        // -------------------------------------------------
        // KAS MASUK BERSIH
        // -------------------------------------------------

        const kasMasukBersih = Math.max(totalPembayaran - totalRefund, 0);

        totalKasMasuk += kasMasukBersih;
      }

      return {
        date: period.date,
        value: totalKasMasuk,
      };
    });

    return result;
  }

  static async getChartModal(params: {
    startDate: Date;
    endDate: Date;
    transactionIds?: number[];
  }): Promise<ResponseChartType[] | null> {
    const { startDate, endDate, transactionIds } = params;

    const periods = getChartPeriods(startDate, endDate);

    // Shadow tidak memiliki transaksi
    if (transactionIds !== undefined && transactionIds.length === 0) {
      return periods.map((period) => ({
        date: period.date,
        value: 0,
      }));
    }

    // =====================================================
    // AMBIL SEMUA TRANSAKSI SEKALI
    // =====================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        sortDate: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        id: true,
        sortDate: true,

        details: {
          select: {
            id: true,
            quantity: true,
            hpp: true,
          },
        },
      },
    });

    const ids = transactions.map((transaction) => transaction.id);

    // =====================================================
    // AMBIL SEMUA RETURN SEKALI
    // =====================================================

    const returns =
      ids.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: ids,
              },
            },

            select: {
              transactionId: true,

              details: {
                select: {
                  transactionDetailId: true,
                  quantityReturn: true,
                },
              },
            },
          })
        : [];

    // =====================================================
    // MAP RETURN
    // =====================================================

    const returnByTransaction = new Map<number, Map<number, number>>();

    for (const retur of returns) {
      const detailMap =
        returnByTransaction.get(retur.transactionId) ??
        new Map<number, number>();

      for (const detail of retur.details) {
        detailMap.set(
          detail.transactionDetailId,
          (detailMap.get(detail.transactionDetailId) ?? 0) +
            detail.quantityReturn,
        );
      }

      returnByTransaction.set(retur.transactionId, detailMap);
    }

    // =====================================================
    // HITUNG MODAL PER PERIODE
    // =====================================================

    const result = periods.map((period) => {
      let totalModal = 0;

      for (const transaction of transactions) {
        if (!transaction.sortDate) continue;

        // Transaksi bukan bagian dari periode ini
        if (
          transaction.sortDate < period.startDate ||
          transaction.sortDate > period.endDate
        ) {
          continue;
        }

        const returnDetails = returnByTransaction.get(transaction.id);

        for (const detail of transaction.details) {
          const quantityReturn = returnDetails?.get(detail.id) ?? 0;

          const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

          const hpp = Number(detail.hpp ?? 0);

          const hppNet =
            detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

          totalModal += hppNet;
        }
      }

      return {
        date: period.date,
        value: totalModal,
      };
    });

    return result;
  }

  static async getChartLaba(params: {
    startDate: Date;
    endDate: Date;
    transactionIds?: number[];
  }): Promise<ResponseChartType[] | null> {
    const { startDate, endDate, transactionIds } = params;

    const periods = getChartPeriods(startDate, endDate);

    // =====================================================
    // SHADOW TIDAK MEMILIKI TRANSAKSI
    // =====================================================

    if (transactionIds !== undefined && transactionIds.length === 0) {
      return periods.map((period) => ({
        date: period.date,
        value: 0,
      }));
    }

    // =====================================================
    // AMBIL SEMUA TRANSAKSI SEKALI
    // =====================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        sortDate: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        id: true,
        totalBayar: true,
        sortDate: true,

        details: {
          select: {
            id: true,
            quantity: true,
            hpp: true,
          },
        },
      },
    });

    // =====================================================
    // AMBIL SEMUA RETURN SEKALI
    // =====================================================

    const transactionIdsForReturn = transactions.map(
      (transaction) => transaction.id,
    );

    const returns =
      transactionIdsForReturn.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: transactionIdsForReturn,
              },
            },

            select: {
              transactionId: true,
              totalRefundAll: true,

              details: {
                select: {
                  transactionDetailId: true,
                  quantityReturn: true,
                },
              },
            },
          })
        : [];

    // =====================================================
    // AGREGASI RETURN
    // =====================================================

    const returnByTransaction = new Map<
      number,
      {
        totalRefund: number;
        details: Map<number, number>;
      }
    >();

    for (const retur of returns) {
      const existing = returnByTransaction.get(retur.transactionId);

      const returnStatistic = existing ?? {
        totalRefund: 0,
        details: new Map<number, number>(),
      };

      // Refund
      returnStatistic.totalRefund += Number(retur.totalRefundAll);

      // Quantity return
      for (const detail of retur.details) {
        returnStatistic.details.set(
          detail.transactionDetailId,
          (returnStatistic.details.get(detail.transactionDetailId) ?? 0) +
            detail.quantityReturn,
        );
      }

      returnByTransaction.set(retur.transactionId, returnStatistic);
    }

    // =====================================================
    // AMBIL SEMUA BARANG KELUAR SEKALI
    // =====================================================

    const barangKeluar = await prisma.barangKeluar.findMany({
      where: {
        status: STATUS_INVENTORI_TYPE.POSTED,

        tanggalKeluar: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        tanggalKeluar: true,
        totalNilai: true,
      },
    });

    // =====================================================
    // HITUNG LABA PER PERIODE
    // =====================================================

    const result = periods.map((period) => {
      let totalOmzetSelesai = 0;
      let totalModalSelesai = 0;
      let totalKerugian = 0;

      // ===================================================
      // TRANSAKSI
      // ===================================================

      for (const transaction of transactions) {
        if (!transaction.sortDate) continue;

        // Hanya transaksi pada periode ini
        if (
          transaction.sortDate < period.startDate ||
          transaction.sortDate > period.endDate
        ) {
          continue;
        }

        const totalBayar = Number(transaction.totalBayar);

        const retur = returnByTransaction.get(transaction.id);

        const totalRefundRetur = retur?.totalRefund ?? 0;

        // =================================================
        // OMZET NET
        // =================================================

        const omzetNet = Math.max(totalBayar - totalRefundRetur, 0);

        totalOmzetSelesai += omzetNet;

        // =================================================
        // HPP NET
        // =================================================

        for (const detail of transaction.details) {
          const quantityReturn = retur?.details.get(detail.id) ?? 0;

          const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

          const hpp = Number(detail.hpp ?? 0);

          const hppNet =
            detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

          totalModalSelesai += hppNet;
        }
      }

      // ===================================================
      // BARANG KELUAR / KERUGIAN
      // ===================================================

      for (const item of barangKeluar) {
        if (!item.tanggalKeluar) continue;

        if (
          item.tanggalKeluar < period.startDate ||
          item.tanggalKeluar > period.endDate
        ) {
          continue;
        }

        totalKerugian += Number(item.totalNilai ?? 0);
      }

      // ===================================================
      // LABA
      // ===================================================

      const totalLabaKotorSelesai = totalOmzetSelesai - totalModalSelesai;

      const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;

      return {
        date: period.date,
        value: totalLabaSelesai,
      };
    });

    return result;
  }

  static async getChartProduk(params: {
    startDate: Date;
    endDate: Date;
    transactionIds?: number[];
  }): Promise<ResponseChartType[] | null> {
    const { startDate, endDate, transactionIds } = params;

    const periods = getChartPeriods(startDate, endDate);

    // Shadow tidak memiliki transaksi
    if (transactionIds !== undefined && transactionIds.length === 0) {
      return periods.map((period) => ({
        date: period.date,
        value: 0,
      }));
    }

    const transactionDetails = await prisma.transactionDetail.findMany({
      where: {
        ...(transactionIds !== undefined && {
          transactionId: {
            in: transactionIds,
          },
        }),

        transaction: {
          status: TRANSACTION_STATUS_TYPE.COMPLETED,

          completedAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      },

      select: {
        produkId: true,

        transaction: {
          select: {
            completedAt: true,
          },
        },
      },
    });

    const result = periods.map((period) => {
      const produkUnique = new Set<number>();

      for (const item of transactionDetails) {
        const completedAt = item.transaction.completedAt;

        if (!completedAt) continue;

        if (completedAt >= period.startDate && completedAt <= period.endDate) {
          produkUnique.add(item.produkId);
        }
      }

      return {
        date: period.date,
        value: produkUnique.size,
      };
    });

    return result;
  }

  static async getChartItem(params: {
    startDate: Date;
    endDate: Date;
    transactionIds?: number[];
  }): Promise<ResponseChartType[] | null> {
    const { startDate, endDate, transactionIds } = params;

    const periods = getChartPeriods(startDate, endDate);

    // Shadow tidak memiliki transaksi
    if (transactionIds !== undefined && transactionIds.length === 0) {
      return periods.map((period) => ({
        date: period.date,
        value: 0,
      }));
    }

    // =====================================================
    // AMBIL SEMUA TRANSAKSI SEKALI
    // =====================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        sortDate: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        id: true,
        totalItem: true,
        sortDate: true,
      },
    });

    const ids = transactions.map((transaction) => transaction.id);

    // =====================================================
    // AMBIL SEMUA RETURN SEKALI
    // =====================================================

    const returns =
      ids.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: ids,
              },
            },

            select: {
              transactionId: true,

              details: {
                select: {
                  quantityReturn: true,
                },
              },
            },
          })
        : [];

    // =====================================================
    // HITUNG TOTAL ITEM RETURN PER TRANSAKSI
    // =====================================================

    const returnByTransaction = new Map<number, number>();

    for (const retur of returns) {
      const totalItemReturn = retur.details.reduce(
        (total, detail) => total + detail.quantityReturn,
        0,
      );

      returnByTransaction.set(
        retur.transactionId,
        (returnByTransaction.get(retur.transactionId) ?? 0) + totalItemReturn,
      );
    }

    // =====================================================
    // HITUNG ITEM PER PERIODE
    // =====================================================

    const result = periods.map((period) => {
      let totalItem = 0;

      for (const transaction of transactions) {
        if (!transaction.sortDate) continue;

        // Transaksi bukan bagian dari periode ini
        if (
          transaction.sortDate < period.startDate ||
          transaction.sortDate > period.endDate
        ) {
          continue;
        }

        const totalItemReturn = returnByTransaction.get(transaction.id) ?? 0;

        const totalItemNet = Math.max(
          transaction.totalItem - totalItemReturn,
          0,
        );

        totalItem += totalItemNet;
      }

      return {
        date: period.date,
        value: totalItem,
      };
    });

    return result;
  }

  static async getChartMetodePembayaran(params: {
    startDate: Date;
    endDate: Date;
    transactionIds?: number[];
  }): Promise<ResponseChartMetodePembayaranType[] | null> {
    const { startDate, endDate, transactionIds } = params;

    // =====================================================
    // SHADOW TIDAK MEMILIKI TRANSAKSI
    // =====================================================

    if (transactionIds !== undefined && transactionIds.length === 0) {
      return PAYMENT_METHODS.map((item) => ({
        label: item,
        value: 0,
        persentase: 0,
      }));
    }

    // =====================================================
    // TRANSACTION
    // =====================================================

    const result = await prisma.transaction.groupBy({
      by: ["metodePembayaran"],

      where: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        completedAt: {
          gte: startDate,
          lte: endDate,
        },
      },

      _count: {
        id: true,
      },
    });

    // =====================================================
    // TOTAL TRANSAKSI
    // =====================================================

    const totalTransaksi = result.reduce(
      (total, item) => total + item._count.id,
      0,
    );

    // =====================================================
    // MAP PAYMENT METHOD
    // =====================================================

    const countMap = new Map(
      result.map((item) => [item.metodePembayaran, item._count.id]),
    );

    // =====================================================
    // FINAL RESULT
    // =====================================================

    return PAYMENT_METHODS.map((item) => {
      const value = countMap.get(item) ?? 0;

      return {
        label: item,
        value,

        persentase:
          totalTransaksi === 0
            ? 0
            : Number(((value / totalTransaksi) * 100).toFixed(2)),
      };
    });
  }

  static async getStatistikTopPelanggan(params: {
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      sortTotalTransaksi?: "desc" | "asc";
      sortTotalNilaiTransaksi?: "desc" | "asc";
    };
    noLimit?: boolean;
    transactionIds?: number[];
  }): Promise<ResponseStatistikTopPelangganWithMetaType | null> {
    const { query, noLimit = false, transactionIds } = params;

    const {
      page = 1,
      limit = 8,
      search,
      startDate,
      endDate,
      sortTotalNilaiTransaksi,
      sortTotalTransaksi,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    // =========================================================
    // TRANSACTION
    // =========================================================

    const conditional: Prisma.TransactionWhereInput = {
      ...(transactionIds !== undefined && {
        id: {
          in: transactionIds,
        },
      }),

      status: TRANSACTION_STATUS_TYPE.COMPLETED,

      ...(startDate || endDate
        ? {
            completedAt: {
              ...(startDate && {
                gte: startDate,
              }),

              ...(endDate && {
                lte: endDate,
              }),
            },
          }
        : {}),

      ...(search
        ? {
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
          }
        : {}),
    };

    const transactions = await prisma.transaction.findMany({
      where: conditional,

      select: {
        id: true,
        pelangganId: true,
        totalBayar: true,
      },
    });

    // =========================================================
    // RETURN APPROVED
    // =========================================================

    const ids = transactions.map((item) => item.id);

    const returns =
      ids.length > 0
        ? await prisma.returnTransaction.findMany({
            where: {
              status: RETURN_STATUS.APPROVED,

              transactionId: {
                in: ids,
              },
            },

            select: {
              transactionId: true,
              totalRefundAll: true,
            },
          })
        : [];

    // =========================================================
    // REFUND PER TRANSACTION
    // =========================================================

    const refundByTransaction = new Map<number, number>();

    for (const retur of returns) {
      refundByTransaction.set(
        retur.transactionId,
        (refundByTransaction.get(retur.transactionId) ?? 0) +
          Number(retur.totalRefundAll),
      );
    }

    // =========================================================
    // AGREGASI PELANGGAN
    // =========================================================

    const pelangganMap = new Map<
      number,
      {
        pelangganId: number;
        totalTransaksi: number;
        totalNilaiTransaksi: number;
      }
    >();

    for (const transaction of transactions) {
      if (!transaction.pelangganId) {
        continue;
      }

      const totalRefund = refundByTransaction.get(transaction.id) ?? 0;

      const totalNilaiTransaksi = Math.max(
        Number(transaction.totalBayar) - totalRefund,
        0,
      );

      const existing = pelangganMap.get(transaction.pelangganId);

      if (existing) {
        existing.totalTransaksi += 1;
        existing.totalNilaiTransaksi += totalNilaiTransaksi;
      } else {
        pelangganMap.set(transaction.pelangganId, {
          pelangganId: transaction.pelangganId,
          totalTransaksi: 1,
          totalNilaiTransaksi,
        });
      }
    }

    // =========================================================
    // TOTAL DATA
    // =========================================================

    const totalData = pelangganMap.size;

    if (totalData === 0) {
      return null;
    }

    // =========================================================
    // RANKING TRANSAKSI
    // =========================================================

    const rankTransaksiMap = new Map<number, number>();

    [...pelangganMap.values()]
      .sort((a, b) => b.totalTransaksi - a.totalTransaksi)
      .forEach((item, index) => {
        rankTransaksiMap.set(item.pelangganId, index < 5 ? index + 1 : 0);
      });

    // =========================================================
    // RANKING NILAI TRANSAKSI
    // =========================================================

    const rankNilaiTransaksiMap = new Map<number, number>();

    [...pelangganMap.values()]
      .sort((a, b) => b.totalNilaiTransaksi - a.totalNilaiTransaksi)
      .forEach((item, index) => {
        rankNilaiTransaksiMap.set(item.pelangganId, index < 5 ? index + 1 : 0);
      });

    // =========================================================
    // SORT
    // =========================================================

    const sortedData = [...pelangganMap.values()].sort((a, b) => {
      if (sortTotalTransaksi) {
        return sortTotalTransaksi === "desc"
          ? b.totalTransaksi - a.totalTransaksi
          : a.totalTransaksi - b.totalTransaksi;
      }

      if (sortTotalNilaiTransaksi) {
        return sortTotalNilaiTransaksi === "desc"
          ? b.totalNilaiTransaksi - a.totalNilaiTransaksi
          : a.totalNilaiTransaksi - b.totalNilaiTransaksi;
      }

      return b.totalTransaksi - a.totalTransaksi;
    });

    // =========================================================
    // PAGINATION
    // =========================================================

    const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);

    const paginatedData = noLimit
      ? sortedData
      : sortedData.slice((currentPage - 1) * limit, currentPage * limit);

    // =========================================================
    // PELANGGAN
    // =========================================================

    const pelanggan = await prisma.pelanggan.findMany({
      where: {
        id: {
          in: paginatedData.map((item) => item.pelangganId),
        },
      },

      select: {
        id: true,
        nama: true,
        noWa: true,
        isActive: true,
      },
    });

    const pelangganMapResponse = new Map(
      pelanggan.map((item) => [item.id, item]),
    );

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      data: paginatedData.map((item) => {
        const pelanggan = pelangganMapResponse.get(item.pelangganId);

        return {
          id: item.pelangganId,
          nama: pelanggan?.nama ?? "-",
          noWa: pelanggan?.noWa ?? "-",
          isActive: pelanggan?.isActive ?? false,

          totalTransaksi: item.totalTransaksi,

          totalNilaiTransaksi: item.totalNilaiTransaksi,

          rankTransaksi: rankTransaksiMap.get(item.pelangganId) ?? null,

          rankNilaiTransaksi:
            rankNilaiTransaksiMap.get(item.pelangganId) ?? null,
        };
      }),

      meta: {
        totalData,
        totalPage,
        currentPage: noLimit ? 1 : currentPage,
        limit: noLimit ? totalData : limit,
      },
    };
  }

  static async getStatistikTopProduk(params: {
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      kategori?: number;
      sortQty?: "desc" | "asc";
      sortOmzet?: "desc" | "asc";
    };
    noLimit?: boolean;
    transactionIds?: number[];
  }): Promise<ResponseStatistikTopProdukWithMetaType | null> {
    const { query, noLimit = false, transactionIds } = params;

    const {
      page = 1,
      limit = 8,
      search,
      startDate,
      endDate,
      kategori,
      sortQty,
      sortOmzet,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    // =========================================================
    // FILTER TRANSACTION DETAIL
    // =========================================================

    const conditional: Prisma.TransactionDetailWhereInput = {
      transaction: {
        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        ...(startDate || endDate
          ? {
              completedAt: {
                ...(startDate && {
                  gte: startDate,
                }),

                ...(endDate && {
                  lte: endDate,
                }),
              },
            }
          : {}),
      },

      produk: {
        ...(kategori
          ? {
              kategoriId: kategori,
            }
          : {}),

        ...(search
          ? {
              OR: [
                {
                  nama: {
                    contains: search,
                  },
                },
                {
                  kode: {
                    contains: search,
                  },
                },
              ],
            }
          : {}),
      },
    };

    // =========================================================
    // TRANSACTION DETAIL
    // =========================================================

    const transactionDetails = await prisma.transactionDetail.findMany({
      where: conditional,

      select: {
        id: true,
        produkId: true,
        quantity: true,
        subtotal: true,

        transaction: {
          select: {
            id: true,
          },
        },
      },
    });

    if (transactionDetails.length === 0) {
      return null;
    }

    const transactionIdsForReturn = [
      ...new Set(transactionDetails.map((item) => item.transaction.id)),
    ];

    // =========================================================
    // RETURN APPROVED
    // =========================================================

    const returns = await prisma.returnTransaction.findMany({
      where: {
        status: RETURN_STATUS.APPROVED,

        transactionId: {
          in: transactionIdsForReturn,
        },
      },

      select: {
        transactionId: true,
        totalRefundAll: true,

        details: {
          select: {
            transactionDetailId: true,
            quantityReturn: true,
            totalRefund: true,
          },
        },
      },
    });

    // =========================================================
    // AGREGASI RETURN
    // =========================================================

    const returnByTransaction = new Map<number, ReturnStatistic>();

    for (const retur of returns) {
      let statistic = returnByTransaction.get(retur.transactionId);

      if (!statistic) {
        statistic = {
          totalRefund: 0,
          totalRefundDetailAll: 0,
          details: new Map<number, ReturnDetailStatistic>(),
        };

        returnByTransaction.set(retur.transactionId, statistic);
      }

      statistic.totalRefund += Number(retur.totalRefundAll);

      for (const detail of retur.details) {
        const refundDetail = Number(detail.totalRefund);

        statistic.totalRefundDetailAll += refundDetail;

        const existing = statistic.details.get(detail.transactionDetailId);

        if (existing) {
          existing.quantityReturn += detail.quantityReturn;

          existing.totalRefundDetail += refundDetail;
        } else {
          statistic.details.set(detail.transactionDetailId, {
            quantityReturn: detail.quantityReturn,

            totalRefundDetail: refundDetail,
          });
        }
      }
    }

    // =========================================================
    // AGREGASI PRODUK
    // =========================================================

    const produkMap = new Map<
      number,
      {
        produkId: number;
        totalQty: number;
        totalOmzet: number;
      }
    >();

    for (const detail of transactionDetails) {
      const retur = returnByTransaction.get(detail.transaction.id);

      const returnDetail = retur?.details.get(detail.id);

      const quantityReturn = returnDetail?.quantityReturn ?? 0;

      const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

      const subtotal = Number(detail.subtotal);

      // =======================================================
      // ALOKASI REFUND
      // =======================================================

      let refundAllocated = 0;

      if (retur && returnDetail && retur.totalRefundDetailAll > 0) {
        refundAllocated =
          (returnDetail.totalRefundDetail / retur.totalRefundDetailAll) *
          retur.totalRefund;
      }

      // =======================================================
      // OMZET NET
      // =======================================================

      const omzetNet = Math.max(subtotal - refundAllocated, 0);

      const existing = produkMap.get(detail.produkId);

      if (existing) {
        existing.totalQty += quantityNet;
        existing.totalOmzet += omzetNet;
      } else {
        produkMap.set(detail.produkId, {
          produkId: detail.produkId,
          totalQty: quantityNet,
          totalOmzet: omzetNet,
        });
      }
    }

    // =========================================================
    // TOTAL DATA
    // =========================================================

    const totalData = produkMap.size;

    if (totalData === 0) {
      return null;
    }

    const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);

    // =========================================================
    // RANK QTY
    // =========================================================

    const rankQtyMap = new Map<number, number>();

    [...produkMap.values()]
      .sort((a, b) => b.totalQty - a.totalQty)
      .forEach((item, index) => {
        rankQtyMap.set(item.produkId, index + 1);
      });

    // =========================================================
    // RANK OMZET
    // =========================================================

    const rankOmzetMap = new Map<number, number>();

    [...produkMap.values()]
      .sort((a, b) => b.totalOmzet - a.totalOmzet)
      .forEach((item, index) => {
        rankOmzetMap.set(item.produkId, index + 1);
      });

    // =========================================================
    // PRODUK + KATEGORI
    // =========================================================

    const produkKategori = await prisma.produk.findMany({
      where: {
        id: {
          in: [...produkMap.keys()],
        },
      },

      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,

        kategori: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    const produkMapResponse = new Map(
      produkKategori.map((item) => [item.id, item]),
    );

    // =========================================================
    // PRODUK -> KATEGORI
    // =========================================================

    const kategoriByProduk = new Map<number, number>();

    for (const produk of produkKategori) {
      kategoriByProduk.set(produk.id, produk.kategori.id);
    }

    // =========================================================
    // GROUP BERDASARKAN KATEGORI
    // =========================================================

    const produkByKategori = new Map<
      number,
      Array<{
        produkId: number;
        totalQty: number;
        totalOmzet: number;
      }>
    >();

    for (const produk of produkMap.values()) {
      const kategoriId = kategoriByProduk.get(produk.produkId);

      if (kategoriId === undefined) {
        continue;
      }

      const existing = produkByKategori.get(kategoriId) ?? [];

      existing.push(produk);

      produkByKategori.set(kategoriId, existing);
    }

    // =========================================================
    // RANK KATEGORI
    // =========================================================

    const rankKategoriMap = new Map<number, number>();

    for (const produkList of produkByKategori.values()) {
      const topProduk = produkList.sort((a, b) => b.totalQty - a.totalQty)[0];

      if (topProduk) {
        rankKategoriMap.set(topProduk.produkId, 1);
      }
    }

    // =========================================================
    // SORT
    // =========================================================

    const sortedData = [...produkMap.values()].sort((a, b) => {
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQty - a.totalQty
          : a.totalQty - b.totalQty;
      }

      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      return b.totalQty - a.totalQty;
    });

    // =========================================================
    // PAGINATION
    // =========================================================

    const paginatedData = noLimit
      ? sortedData
      : sortedData.slice((currentPage - 1) * limit, currentPage * limit);

    // =========================================================
    // TOTAL OMZET
    // =========================================================

    const totalOmzet = [...produkMap.values()].reduce(
      (total, item) => total + item.totalOmzet,
      0,
    );

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      data: paginatedData.map((item) => {
        const produk = produkMapResponse.get(item.produkId);

        const persentaseOmzet =
          totalOmzet > 0
            ? Number(((item.totalOmzet / totalOmzet) * 100).toFixed(2))
            : 0;

        const rankQty = rankQtyMap.get(item.produkId);

        const rankOmzet = rankOmzetMap.get(item.produkId);

        const rankKategori = rankKategoriMap.get(item.produkId);

        return {
          id: item.produkId,

          nama: produk?.nama ?? "-",

          kode: produk?.kode ?? "-",

          kategori: produk?.kategori?.nama ?? "-",

          img: produk?.img
            ? generateImgUrl({
                filename: produk.img,
                folderPath: "produk",
              })
            : "-",

          totalTerjual: item.totalQty,

          totalOmzet: item.totalOmzet,

          rankQty: rankQty !== undefined && rankQty <= 5 ? rankQty : null,

          rankOmzet:
            rankOmzet !== undefined && rankOmzet <= 5 ? rankOmzet : null,

          rankKategori:
            rankKategori !== undefined && rankKategori <= 5
              ? rankKategori
              : null,

          value: persentaseOmzet,
        };
      }),

      meta: {
        totalData,
        totalPage,

        currentPage: noLimit ? 1 : currentPage,

        limit: noLimit ? totalData : limit,
      },
    };
  }

  static async getLaporanPenjualanProduk(params: {
    startDate?: string | Date;
    endDate?: string | Date;
    sortQty?: "asc" | "desc";
    sortOmzet?: "asc" | "desc";
    sortLaba?: "asc" | "desc";
    transactionIds?: number[];
  }): Promise<ResponseLaporanProdukByKategoriType | null> {
    const { startDate, endDate, sortQty, sortOmzet, sortLaba, transactionIds } =
      params;

    const transactions = await prisma.transaction.findMany({
      where: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        ...(startDate || endDate
          ? {
              completedAt: {
                ...(startDate && {
                  gte: new Date(startDate),
                }),
                ...(endDate && {
                  lte: new Date(endDate),
                }),
              },
            }
          : {}),
      },

      select: {
        id: true,

        details: {
          select: {
            id: true,
            produkId: true,
            quantity: true,
            subtotal: true,
            hpp: true,

            produk: {
              select: {
                kategori: {
                  select: {
                    id: true,
                    nama: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (transactions.length === 0) {
      return null;
    }

    const transactionIdsResult = transactions.map(
      (transaction) => transaction.id,
    );

    const returns = await prisma.returnTransaction.findMany({
      where: {
        status: RETURN_STATUS.APPROVED,
        transactionId: {
          in: transactionIdsResult,
        },
      },

      select: {
        transactionId: true,
        totalRefundAll: true,

        details: {
          select: {
            transactionDetailId: true,
            quantityReturn: true,
            totalRefund: true,
          },
        },
      },
    });

    const returnByTransaction = new Map<
      number,
      {
        totalRefund: number;
        totalRefundDetailAll: number;
        details: Map<
          number,
          {
            quantityReturn: number;
            totalRefundDetail: number;
          }
        >;
      }
    >();

    for (const retur of returns) {
      const existingTransaction = returnByTransaction.get(
        retur.transactionId,
      ) ?? {
        totalRefund: 0,
        totalRefundDetailAll: 0,
        details: new Map(),
      };

      existingTransaction.totalRefund += Number(retur.totalRefundAll ?? 0);

      for (const detail of retur.details) {
        const existingDetail = existingTransaction.details.get(
          detail.transactionDetailId,
        );

        if (existingDetail) {
          existingDetail.quantityReturn += detail.quantityReturn;

          existingDetail.totalRefundDetail += Number(detail.totalRefund ?? 0);
        } else {
          existingTransaction.details.set(detail.transactionDetailId, {
            quantityReturn: detail.quantityReturn,
            totalRefundDetail: Number(detail.totalRefund ?? 0),
          });
        }

        existingTransaction.totalRefundDetailAll += Number(
          detail.totalRefund ?? 0,
        );
      }

      returnByTransaction.set(retur.transactionId, existingTransaction);
    }

    const kategoriMap = new Map<
      number,
      {
        kategoriId: number;
        namaKategori: string;
        produkIds: Set<number>;
        totalQtyTerjual: number;
        totalOmzet: number;
        totalLaba: number;
      }
    >();

    const produkIdsTerjual = new Set<number>();

    for (const transaction of transactions) {
      const returnTransaction = returnByTransaction.get(transaction.id);

      for (const detail of transaction.details) {
        const kategori = detail.produk.kategori;

        if (!kategori) {
          continue;
        }

        const returnDetail = returnTransaction?.details.get(detail.id);

        const quantityReturn = returnDetail?.quantityReturn ?? 0;

        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        if (quantityNet <= 0) {
          continue;
        }

        const subtotal = Number(detail.subtotal);

        const totalRefund = Number(returnDetail?.totalRefundDetail ?? 0);

        const omzetNet = Math.max(subtotal - totalRefund, 0);

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        const labaNet = omzetNet - hppNet;

        produkIdsTerjual.add(detail.produkId);

        const existingKategori = kategoriMap.get(kategori.id);

        if (existingKategori) {
          existingKategori.produkIds.add(detail.produkId);

          existingKategori.totalQtyTerjual += quantityNet;

          existingKategori.totalOmzet += omzetNet;

          existingKategori.totalLaba += labaNet;
        } else {
          kategoriMap.set(kategori.id, {
            kategoriId: kategori.id,
            namaKategori: kategori.nama,
            produkIds: new Set([detail.produkId]),
            totalQtyTerjual: quantityNet,
            totalOmzet: omzetNet,
            totalLaba: labaNet,
          });
        }
      }
    }

    const kategori: ResponseLaporanProdukDetailByKategoriType[] = [
      ...kategoriMap.values(),
    ].map((item) => ({
      kategoriId: item.kategoriId,
      namaKategori: item.namaKategori,
      totalProdukTerjual: item.produkIds.size,
      totalQtyTerjual: item.totalQtyTerjual,
      totalOmzet: item.totalOmzet,
      totalLaba: item.totalLaba,
    }));

    const sortedKategori = kategori.sort((a, b) => {
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQtyTerjual - a.totalQtyTerjual
          : a.totalQtyTerjual - b.totalQtyTerjual;
      }

      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      if (sortLaba) {
        return sortLaba === "desc"
          ? b.totalLaba - a.totalLaba
          : a.totalLaba - b.totalLaba;
      }

      return b.totalQtyTerjual - a.totalQtyTerjual;
    });

    const totalQtyTerjual = sortedKategori.reduce(
      (total, item) => total + item.totalQtyTerjual,
      0,
    );

    const totalOmzet = sortedKategori.reduce(
      (total, item) => total + item.totalOmzet,
      0,
    );

    const totalLaba = sortedKategori.reduce(
      (total, item) => total + item.totalLaba,
      0,
    );

    return {
      totalProdukTerjual: produkIdsTerjual.size,
      totalQtyTerjual,
      totalLaba,
      totalOmzet,
      kategori: sortedKategori,
    };
  }

  static async getLaporanPenjualanProdukByKategori(params: {
    kategoriId: number;
    startDate?: string | Date;
    endDate?: string | Date;
    sortQty?: "asc" | "desc";
    sortOmzet?: "asc" | "desc";
    sortLaba?: "asc" | "desc";
    transactionIds?: number[];
  }): Promise<ResponseDaftarLaporanProdukByKategoriType | null> {
    const {
      kategoriId,
      startDate,
      endDate,
      sortQty,
      sortOmzet,
      sortLaba,
      transactionIds,
    } = params;

    const transactions = await prisma.transaction.findMany({
      where: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        ...(transactionIds !== undefined && {
          id: {
            in: transactionIds,
          },
        }),

        ...(startDate || endDate
          ? {
              completedAt: {
                ...(startDate && {
                  gte: new Date(startDate),
                }),
                ...(endDate && {
                  lte: new Date(endDate),
                }),
              },
            }
          : {}),
      },

      select: {
        id: true,

        details: {
          where: {
            produk: {
              kategoriId,
            },
          },

          select: {
            id: true,
            produkId: true,
            quantity: true,
            subtotal: true,
            hpp: true,

            produk: {
              select: {
                id: true,
                nama: true,
                kode: true,
                img: true,
                kategoriId: true,
              },
            },
          },
        },
      },
    });

    if (transactions.length === 0) {
      return null;
    }

    const transactionIdsResult = transactions.map(
      (transaction) => transaction.id,
    );

    const returns = await prisma.returnTransaction.findMany({
      where: {
        status: RETURN_STATUS.APPROVED,

        transactionId: {
          in: transactionIdsResult,
        },
      },

      select: {
        transactionId: true,

        details: {
          select: {
            transactionDetailId: true,
            quantityReturn: true,
            totalRefund: true,
          },
        },
      },
    });

    const returnByTransaction = new Map<
      number,
      Map<
        number,
        {
          quantityReturn: number;
          totalRefund: number;
        }
      >
    >();

    for (const retur of returns) {
      const detailMap =
        returnByTransaction.get(retur.transactionId) ??
        new Map<
          number,
          {
            quantityReturn: number;
            totalRefund: number;
          }
        >();

      for (const detail of retur.details) {
        const existing = detailMap.get(detail.transactionDetailId);

        if (existing) {
          existing.quantityReturn += detail.quantityReturn;

          existing.totalRefund += Number(detail.totalRefund ?? 0);
        } else {
          detailMap.set(detail.transactionDetailId, {
            quantityReturn: detail.quantityReturn,
            totalRefund: Number(detail.totalRefund ?? 0),
          });
        }
      }

      returnByTransaction.set(retur.transactionId, detailMap);
    }

    const produkMap = new Map<
      number,
      {
        id: number;
        nama: string;
        kode: string | null;
        img: string;
        totalQtyTerjual: number;
        totalOmzet: number;
        totalLaba: number;
      }
    >();

    for (const transaction of transactions) {
      const returnDetails = returnByTransaction.get(transaction.id);

      for (const detail of transaction.details) {
        const produk = detail.produk;

        const returnDetail = returnDetails?.get(detail.id);

        const quantityReturn = returnDetail?.quantityReturn ?? 0;

        const totalRefund = returnDetail?.totalRefund ?? 0;

        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        if (quantityNet <= 0) {
          continue;
        }

        const omzetNet = Math.max(Number(detail.subtotal) - totalRefund, 0);

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        const labaNet = omzetNet - hppNet;

        const existingProduk = produkMap.get(produk.id);

        if (existingProduk) {
          existingProduk.totalQtyTerjual += quantityNet;

          existingProduk.totalOmzet += omzetNet;

          existingProduk.totalLaba += labaNet;
        } else {
          produkMap.set(produk.id, {
            id: produk.id,
            nama: produk.nama,
            kode: produk.kode,

            img: generateImgUrl({
              filename: produk.img,
              folderPath: "produk",
            }),

            totalQtyTerjual: quantityNet,
            totalOmzet: omzetNet,
            totalLaba: labaNet,
          });
        }
      }
    }

    const produk: ResponseDaftarLaporanProdukDetailByKategoriType[] = [
      ...produkMap.values(),
    ];

    if (produk.length === 0) {
      return null;
    }

    produk.sort((a, b) => {
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQtyTerjual - a.totalQtyTerjual
          : a.totalQtyTerjual - b.totalQtyTerjual;
      }

      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      if (sortLaba) {
        return sortLaba === "desc"
          ? b.totalLaba - a.totalLaba
          : a.totalLaba - b.totalLaba;
      }

      return b.totalQtyTerjual - a.totalQtyTerjual;
    });

    const totalQtyTerjual = produk.reduce(
      (total, item) => total + item.totalQtyTerjual,
      0,
    );

    const totalOmzet = produk.reduce(
      (total, item) => total + item.totalOmzet,
      0,
    );

    const totalLaba = produk.reduce((total, item) => total + item.totalLaba, 0);

    return {
      totalQtyTerjual,
      totalOmzet,
      totalLaba,
      produk,
    };
  }

  // statistik
  static async statistik(query: {
    startDate?: string | Date;
    endDate?: string | Date;
  }): Promise<ResponseStatistikType | null> {
    const { startDate, endDate } = query;

    const conditional: Prisma.TransactionWhereInput = {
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

    return this.getStatistikTransaction(conditional, {
      startDate,
      endDate,
    });
  }

  static async ringkasanStatistikTransaction(query: {
    startDate?: string | Date;
    endDate?: string | Date;
    metodePembayaran?: PAYMENT_METHOD_TYPE;
    statusTempo?: TEMPO_STATUS_TYPE;
    statusTransaction?: TRANSACTION_STATUS_TYPE;
  }): Promise<ResponseRingkasanStatistikType | null> {
    const {
      startDate,
      endDate,
      metodePembayaran,
      statusTempo,
      statusTransaction,
    } = query;

    // =========================================================
    // FILTER TRANSACTION
    // =========================================================

    const andConditions: Prisma.TransactionWhereInput[] = [];

    // =========================================================
    // STATUS TEMPO
    // =========================================================

    if (statusTempo) {
      andConditions.push({
        tempo: {
          status: statusTempo,
        },
      });
    }

    // =========================================================
    // METODE PEMBAYARAN
    // =========================================================

    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    // =========================================================
    // STATUS TRANSACTION
    // =========================================================

    if (statusTransaction) {
      andConditions.push({
        status: statusTransaction,
      });
    }

    // =========================================================
    // FILTER TANGGAL
    // =========================================================

    if (startDate || endDate) {
      const dateCondition = {
        ...(startDate && {
          gte: startDate,
        }),

        ...(endDate && {
          lte: endDate,
        }),
      };

      if (statusTransaction === TRANSACTION_STATUS_TYPE.BOOKING) {
        andConditions.push({
          status: TRANSACTION_STATUS_TYPE.BOOKING,

          createdAt: dateCondition,
        });
      } else if (statusTransaction) {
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
                notIn: [
                  TRANSACTION_STATUS_TYPE.BOOKING,
                  TRANSACTION_STATUS_TYPE.CANCELLED,
                ],
              },

              completedAt: dateCondition,
            },
          ],
        });
      }
    }

    const conditional: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    return this.getRingkasanStatistikTransaction(conditional, {
      startDate,
      endDate,
      metodePembayaran,
    });
  }

  // chart omzet
  static async chartOmzet(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    return StatistikServices.getChartOmzet({
      startDate,
      endDate,
    });
  }

  // chart kas masuk (updated)
  static async chartKasMasuk(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    return StatistikServices.getChartKasMasuk({
      startDate,
      endDate,
    });
  }

  // (check)
  static async chartKerugian(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    // =======================================================
    // AMBIL SEMUA BARANG KELUAR SEKALI
    // =======================================================

    const barangKeluar = await prisma.barangKeluar.findMany({
      where: {
        status: STATUS_INVENTORI_TYPE.POSTED,

        tanggalKeluar: {
          gte: startDate,
          lte: endDate,
        },
      },

      select: {
        tanggalKeluar: true,
        totalNilai: true,
      },
    });

    // =======================================================
    // KELOMPOKKAN SESUAI PERIODE
    // =======================================================

    const result = periods.map((period) => {
      let totalKerugianBarangKeluar = 0;

      for (const item of barangKeluar) {
        if (!item.tanggalKeluar) continue;

        if (
          item.tanggalKeluar >= period.startDate &&
          item.tanggalKeluar <= period.endDate
        ) {
          totalKerugianBarangKeluar += Number(item.totalNilai ?? 0);
        }
      }

      return {
        date: period.date,
        value: totalKerugianBarangKeluar,
      };
    });

    return result;
  }

  // chart modal (check)
  static async chartModal(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    return StatistikServices.getChartModal({
      startDate,
      endDate,
    });
  }

  // chart laba (updated)
  static async chartLaba(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    return StatistikServices.getChartLaba({
      startDate,
      endDate,
    });
  }

  // chart produk
  static async chartProduk(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    return StatistikServices.getChartProduk({
      startDate,
      endDate,
    });
  }

  // chart barang rusak
  static async chartBarangRusak(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    // =======================================================
    // AMBIL SEMUA BARANG RUSAK SEKALI
    // =======================================================

    const barangKeluar = await prisma.barangKeluar.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },

        jenisKeluar: {
          nama: {
            equals: "rusak",
          },
        },
      },

      select: {
        createdAt: true,

        detailBarangKeluars: {
          select: {
            jumlahStok: true,
          },
        },
      },
    });

    // =======================================================
    // HITUNG BARANG RUSAK PER PERIODE
    // =======================================================

    const result = periods.map((period) => {
      let total = 0;

      for (const barang of barangKeluar) {
        if (!barang.createdAt) continue;

        // Barang keluar bukan bagian dari periode ini
        if (
          barang.createdAt < period.startDate ||
          barang.createdAt > period.endDate
        ) {
          continue;
        }

        const totalDetail = barang.detailBarangKeluars.reduce(
          (subtotal, detail) => subtotal + detail.jumlahStok,
          0,
        );

        total += totalDetail;
      }

      return {
        date: period.date,
        value: total,
      };
    });

    return result;
  }

  // chart barang hilang
  static async chartBarangHilang(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    // =======================================================
    // AMBIL SEMUA BARANG HILANG SEKALI
    // =======================================================

    const barangKeluar = await prisma.barangKeluar.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },

        jenisKeluar: {
          nama: {
            equals: "hilang",
          },
        },
      },

      select: {
        createdAt: true,

        detailBarangKeluars: {
          select: {
            jumlahStok: true,
          },
        },
      },
    });

    // =======================================================
    // HITUNG BARANG HILANG PER PERIODE
    // =======================================================

    const result = periods.map((period) => {
      let total = 0;

      for (const barang of barangKeluar) {
        if (!barang.createdAt) continue;

        // Barang keluar bukan bagian dari periode ini
        if (
          barang.createdAt < period.startDate ||
          barang.createdAt > period.endDate
        ) {
          continue;
        }

        const totalDetail = barang.detailBarangKeluars.reduce(
          (subtotal, detail) => subtotal + detail.jumlahStok,
          0,
        );

        total += totalDetail;
      }

      return {
        date: period.date,
        value: total,
      };
    });

    return result;
  }

  // chart item
  static async chartItem(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    return StatistikServices.getChartItem({
      startDate,
      endDate,
    });
  }

  // chart metode pembayaran
  static async chartMetodePembayaran(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartMetodePembayaranType[] | null> {
    return StatistikServices.getChartMetodePembayaran({
      startDate,
      endDate,
    });
  }
  // statistik top pelanggan
  static async statistikTopPelanggan(
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      sortTotalTransaksi?: "desc" | "asc";
      sortTotalNilaiTransaksi?: "desc" | "asc";
    },
    noLimit?: boolean,
  ): Promise<ResponseStatistikTopPelangganWithMetaType | null> {
    return StatistikServices.getStatistikTopPelanggan({
      query,
      noLimit,
    });
  }

  // statistik top produk
  static async statistikTopProduk(
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      kategori?: number;
      sortQty?: "desc" | "asc";
      sortOmzet?: "desc" | "asc";
    },
    noLimit?: boolean,
  ): Promise<ResponseStatistikTopProdukWithMetaType | null> {
    const {
      page = 1,
      limit = 8,
      search,
      startDate,
      endDate,
      kategori,
      sortQty,
      sortOmzet,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    // =========================================================
    // FILTER TRANSACTION DETAIL
    // =========================================================

    const conditional: Prisma.TransactionDetailWhereInput = {
      transaction: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,

        ...(startDate || endDate
          ? {
              completedAt: {
                ...(startDate && {
                  gte: startDate,
                }),

                ...(endDate && {
                  lte: endDate,
                }),
              },
            }
          : {}),
      },

      produk: {
        ...(kategori
          ? {
              kategoriId: kategori,
            }
          : {}),

        ...(search
          ? {
              OR: [
                {
                  nama: {
                    contains: search,
                  },
                },
                {
                  kode: {
                    contains: search,
                  },
                },
              ],
            }
          : {}),
      },
    };

    // =========================================================
    // TRANSACTION DETAIL
    // =========================================================

    const transactionDetails = await prisma.transactionDetail.findMany({
      where: conditional,

      select: {
        id: true,
        produkId: true,
        quantity: true,
        subtotal: true,

        transaction: {
          select: {
            id: true,
          },
        },
      },
    });

    if (transactionDetails.length === 0) {
      return null;
    }

    // =========================================================
    // TRANSACTION IDS
    // =========================================================

    const transactionIds = [
      ...new Set(transactionDetails.map((item) => item.transaction.id)),
    ];

    // =========================================================
    // RETURN APPROVED
    // =========================================================

    const returns = await prisma.returnTransaction.findMany({
      where: {
        status: RETURN_STATUS.APPROVED,

        transactionId: {
          in: transactionIds,
        },
      },

      select: {
        transactionId: true,
        totalRefundAll: true,

        details: {
          select: {
            transactionDetailId: true,
            quantityReturn: true,
            totalRefund: true,
          },
        },
      },
    });

    const returnByTransaction = new Map<number, ReturnStatistic>();

    // =========================================================
    // AGREGASI RETURN
    // =========================================================

    for (const retur of returns) {
      let statistic = returnByTransaction.get(retur.transactionId);

      if (!statistic) {
        statistic = {
          totalRefund: 0,
          totalRefundDetailAll: 0,
          details: new Map<number, ReturnDetailStatistic>(),
        };

        returnByTransaction.set(retur.transactionId, statistic);
      }

      // -------------------------------------------------------
      // TOTAL REFUND
      // -------------------------------------------------------

      statistic.totalRefund += Number(retur.totalRefundAll);

      // -------------------------------------------------------
      // RETURN DETAIL
      // -------------------------------------------------------

      for (const detail of retur.details) {
        const refundDetail = Number(detail.totalRefund);

        statistic.totalRefundDetailAll += refundDetail;

        const existing = statistic.details.get(detail.transactionDetailId);

        if (existing) {
          existing.quantityReturn += detail.quantityReturn;

          existing.totalRefundDetail += refundDetail;
        } else {
          statistic.details.set(detail.transactionDetailId, {
            quantityReturn: detail.quantityReturn,

            totalRefundDetail: refundDetail,
          });
        }
      }
    }

    // =========================================================
    // AGREGASI PRODUK
    // =========================================================

    const produkMap = new Map<
      number,
      {
        produkId: number;
        totalQty: number;
        totalOmzet: number;
      }
    >();

    for (const detail of transactionDetails) {
      const retur = returnByTransaction.get(detail.transaction.id);

      // -------------------------------------------------------
      // QUANTITY RETURN
      // -------------------------------------------------------

      const returnDetail = retur?.details.get(detail.id);

      const quantityReturn = returnDetail?.quantityReturn ?? 0;

      // -------------------------------------------------------
      // QUANTITY NET
      // -------------------------------------------------------

      const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

      // -------------------------------------------------------
      // SUBTOTAL
      // -------------------------------------------------------

      const subtotal = Number(detail.subtotal);

      // -------------------------------------------------------
      // ALOKASI REFUND
      // -------------------------------------------------------

      let refundAllocated = 0;

      if (retur && returnDetail && retur.totalRefundDetailAll > 0) {
        refundAllocated =
          (returnDetail.totalRefundDetail / retur.totalRefundDetailAll) *
          retur.totalRefund;
      }

      // -------------------------------------------------------
      // OMZET NET
      // -------------------------------------------------------

      const omzetNet = Math.max(subtotal - refundAllocated, 0);

      // -------------------------------------------------------
      // SIMPAN / TAMBAHKAN PRODUK
      // -------------------------------------------------------

      const existing = produkMap.get(detail.produkId);

      if (existing) {
        existing.totalQty += quantityNet;

        existing.totalOmzet += omzetNet;
      } else {
        produkMap.set(detail.produkId, {
          produkId: detail.produkId,

          totalQty: quantityNet,

          totalOmzet: omzetNet,
        });
      }
    }

    // =========================================================
    // TOTAL DATA
    // =========================================================

    const totalData = produkMap.size;

    if (totalData === 0) {
      return null;
    }

    const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);

    // =========================================================
    // RANK QTY
    // Ranking produk secara keseluruhan
    // =========================================================

    const rankQtyMap = new Map<number, number>();

    [...produkMap.values()]
      .sort((a, b) => b.totalQty - a.totalQty)
      .forEach((item, index) => {
        rankQtyMap.set(item.produkId, index + 1);
      });

    // =========================================================
    // RANK OMZET
    // Ranking produk secara keseluruhan
    // =========================================================

    const rankOmzetMap = new Map<number, number>();

    [...produkMap.values()]
      .sort((a, b) => b.totalOmzet - a.totalOmzet)
      .forEach((item, index) => {
        rankOmzetMap.set(item.produkId, index + 1);
      });

    // =========================================================
    // AMBIL DATA PRODUK + KATEGORI
    // =========================================================

    const produkKategori = await prisma.produk.findMany({
      where: {
        id: {
          in: [...produkMap.keys()],
        },
      },

      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,

        kategori: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    const produkMapResponse = new Map(
      produkKategori.map((item) => [item.id, item]),
    );

    // =========================================================
    // MAP PRODUK -> KATEGORI
    // =========================================================

    const kategoriByProduk = new Map<number, number>();

    for (const produk of produkKategori) {
      kategoriByProduk.set(produk.id, produk.kategori.id);
    }

    // =========================================================
    // GROUP PRODUK BERDASARKAN KATEGORI
    // =========================================================

    const produkByKategori = new Map<
      number,
      Array<{
        produkId: number;
        totalQty: number;
        totalOmzet: number;
      }>
    >();

    for (const produk of produkMap.values()) {
      const kategoriId = kategoriByProduk.get(produk.produkId);

      if (kategoriId === undefined) {
        continue;
      }

      const existing = produkByKategori.get(kategoriId) ?? [];

      existing.push(produk);

      produkByKategori.set(kategoriId, existing);
    }

    // =========================================================
    // RANK PRODUK DI DALAM KATEGORI
    //
    // Contoh:
    //
    // Elektronik:
    // iPhone   -> #1
    // Samsung  -> #2
    // Xiaomi   -> #3
    //
    // Fashion:
    // Kaos     -> #1
    // Celana   -> #2
    //
    // Jadi setiap kategori memiliki #1 sendiri.
    // =========================================================

    const rankKategoriMap = new Map<number, number>();

    for (const produkList of produkByKategori.values()) {
      const topProduk = produkList.sort((a, b) => b.totalQty - a.totalQty)[0];

      if (topProduk) {
        rankKategoriMap.set(topProduk.produkId, 1);
      }
    }

    // =========================================================
    // SORT DATA
    // =========================================================

    const sortedData = [...produkMap.values()].sort((a, b) => {
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQty - a.totalQty
          : a.totalQty - b.totalQty;
      }

      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      return b.totalQty - a.totalQty;
    });

    // =========================================================
    // PAGINATION
    // =========================================================

    const paginatedData = noLimit
      ? sortedData
      : sortedData.slice(
          (currentPage - 1) * limit,

          currentPage * limit,
        );

    // =========================================================
    // TOTAL OMZET
    // =========================================================

    const totalOmzet = [...produkMap.values()].reduce(
      (total, item) => total + item.totalOmzet,

      0,
    );

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      data: paginatedData.map((item) => {
        const produk = produkMapResponse.get(item.produkId);

        const persentaseOmzet =
          totalOmzet > 0
            ? Number(((item.totalOmzet / totalOmzet) * 100).toFixed(2))
            : 0;

        const rankQty = rankQtyMap.get(item.produkId);
        const rankOmzet = rankOmzetMap.get(item.produkId);
        const rankKategori = rankKategoriMap.get(item.produkId);

        return {
          id: item.produkId,

          nama: produk?.nama ?? "-",

          kode: produk?.kode ?? "-",

          kategori: produk?.kategori?.nama ?? "-",

          img: produk?.img
            ? generateImgUrl({
                filename: produk.img,
                folderPath: "produk",
              })
            : "-",

          totalTerjual: item.totalQty,

          totalOmzet: item.totalOmzet,

          // Ranking seluruh produk
          rankQty: rankQty !== undefined && rankQty <= 5 ? rankQty : null,

          rankOmzet:
            rankOmzet !== undefined && rankOmzet <= 5 ? rankOmzet : null,

          rankKategori:
            rankKategori !== undefined && rankKategori <= 5
              ? rankKategori
              : null,

          value: persentaseOmzet,
        };
      }),

      meta: {
        totalData,

        totalPage,

        currentPage: noLimit ? 1 : currentPage,

        limit: noLimit ? totalData : limit,
      },
    };
  }

  // statistik pantauan stok
  static async statistikPantauanStok(query: {
    kategori?: number;
  }): Promise<ResponseStatistikPantauanStokType | null> {
    const { kategori } = query;

    const conditional: Prisma.ProdukWhereInput = {
      ...(kategori && {
        kategoriId: kategori,
      }),
    };

    const result = await prisma.produk.findMany({
      where: conditional,
      select: {
        stok: true,
        stokMinimum: true,
      },
    });

    if (result.length === 0) {
      return null;
    }

    let produkRestock = 0;
    let totalItemRestock = 0;

    for (const produk of result) {
      if (produk.stok <= produk.stokMinimum) {
        produkRestock++;

        totalItemRestock += produk.stokMinimum - produk.stok;
      }
    }

    return {
      produkRestock,
      totalItemRestock,
    };
  }

  // =============================================================
  // STATISTIK STOK, MODAL & ESTIMASI OMZET
  // =============================================================
  //
  // Satu kali query produk aktif, dipakai untuk menghitung:
  //
  // GLOBAL:
  // - totalStok           : akumulasi stok seluruh produk aktif
  // - totalModal           : nilai modal yang masih tersimpan di stok
  //                          (stok x hargaModalRataRata / WAC saat ini)
  // - totalEstimasiOmzet   : potensi omzet jika seluruh stok terjual
  //                          di harga jual saat ini (stok x hargaJual)
  //
  // PER KATEGORI:
  // - totalStok            : akumulasi stok produk aktif dalam kategori
  // - totalEstimasiOmzet   : potensi omzet kategori (stok x hargaJual)
  //
  // Digabung dalam 1 response supaya hanya perlu 1 request dari FE.
  //
  // =============================================================

  static async statistikStokModal(): Promise<ResponseStatistikStokModalType | null> {
    const result = await prisma.produk.findMany({
      where: {
        isActive: true,
      },

      select: {
        stok: true,
        hargaJual: true,
        hargaModalRataRata: true,
        kategoriId: true,

        kategori: {
          select: {
            nama: true,
          },
        },
      },
    });

    if (result.length === 0) {
      return null;
    }

    // =========================================================
    // GLOBAL
    // =========================================================

    let totalStok: number = 0;
    let totalModal: number = 0;
    let totalEstimasiOmzet: number = 0;

    // =========================================================
    // PER KATEGORI
    // =========================================================

    const kategoriMap = new Map<number, ResponseStatistikKategoriStokType>();

    // =========================================================
    // SINGLE PASS
    // =========================================================

    for (const produk of result) {
      const hargaModal = Number(produk.hargaModalRataRata);

      const modalProduk = produk.stok * hargaModal;
      const estimasiOmzetProduk = produk.stok * produk.hargaJual;
      const estimasiModalProduk =
        Number(produk.hargaModalRataRata) * produk.stok;

      // ----- GLOBAL -----

      totalStok += produk.stok;
      totalModal += modalProduk;
      totalEstimasiOmzet += estimasiOmzetProduk;

      // ----- KATEGORI -----

      const existing = kategoriMap.get(produk.kategoriId);

      if (existing) {
        existing.totalStok += produk.stok;
        existing.totalEstimasiOmzet += estimasiOmzetProduk;
        existing.totalEstimasiModal += estimasiModalProduk;
        existing.totalProduk += 1;
      } else {
        kategoriMap.set(produk.kategoriId, {
          kategoriId: produk.kategoriId,
          namaKategori: produk.kategori.nama,
          totalStok: produk.stok,
          totalEstimasiOmzet: estimasiOmzetProduk,
          totalEstimasiModal: estimasiModalProduk,
          totalProduk: 1,
        });
      }
    }

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      totalStok,
      totalModal,
      totalEstimasiOmzet,

      kategori: [...kategoriMap.values()].sort(
        (a, b) => b.totalEstimasiOmzet - a.totalEstimasiOmzet,
      ),
    };
  }

  // =============================================================
  // STATISTIK STOK, MODAL & ESTIMASI OMZET PER KATEGORI (DETAIL)
  // =============================================================
  //
  // Sama seperti statistikStokModal(), tapi discoped ke 1 kategori,
  // dan tiap produk ditampilkan detail:
  //
  // - hargaModalRataRata / hargaJual saat ini (snapshot harga)
  // - totalStok    : stok saat ini
  // - totalModal   : stok x hargaModalRataRata
  // - totalOmzet   : stok x hargaJual (estimasi jika seluruh
  //                  stok produk ini terjual)
  // - totalLaba    : totalOmzet - totalModal (estimasi laba
  //                  kotor jika seluruh stok terjual)
  //
  // Diurutkan dari totalOmzet tertinggi.
  //
  // =============================================================]

  static async statistikStokModalDetailKategori(
    kategoriId: number,
  ): Promise<ResponseStatistikStokDetailKategoriType | null> {
    const result = await prisma.produk.findMany({
      where: {
        kategoriId,
        isActive: true,
      },

      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,

        stok: true,
        hargaJual: true,
        hargaModalRataRata: true,
      },
    });

    if (result.length === 0) {
      return null;
    }

    // =========================================================
    // GLOBAL (KATEGORI)
    // =========================================================

    let totalStok = 0;
    let totalModal = 0;
    let totalEstimasiOmzet = 0;

    // =========================================================
    // SINGLE PASS
    // =========================================================

    const produk: ResponseStatistikStokDetailProdukType[] = result.map(
      (item) => {
        const hargaModal = Number(item.hargaModalRataRata);

        const totalModalProduk = item.stok * hargaModal;
        const totalOmzetProduk = item.stok * item.hargaJual;
        const totalLabaProduk = totalOmzetProduk - totalModalProduk;

        // ----- AKUMULASI GLOBAL -----

        totalStok += item.stok;
        totalModal += totalModalProduk;
        totalEstimasiOmzet += totalOmzetProduk;

        return {
          id: item.id,
          nama: item.nama,
          kode: item.kode,

          img: generateImgUrl({
            filename: item.img,
            folderPath: "produk",
          }),

          hargaModalRataRata: hargaModal,
          hargaJual: item.hargaJual,

          totalStok: item.stok,
          totalModal: totalModalProduk,
          totalOmzet: totalOmzetProduk,
          totalLaba: totalLabaProduk,
        };
      },
    );

    // =========================================================
    // SORT
    // =========================================================

    produk.sort((a, b) => b.totalOmzet - a.totalOmzet);

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      totalStok,
      totalModal,
      totalEstimasiOmzet,

      produk,
    };
  }

  // laporan penjualan produk
  static async laporanPenjualanProduk(query: {
    startDate?: string | Date;
    endDate?: string | Date;
    sortQty?: "asc" | "desc";
    sortOmzet?: "asc" | "desc";
    sortLaba?: "asc" | "desc";
  }): Promise<ResponseLaporanProdukByKategoriType | null> {
    return StatistikServices.getLaporanPenjualanProduk(query);
  }

  // daftar laporan penjualan produk
  static async laporanPenjualanProdukByKategori(params: {
    kategoriId: number;
    startDate?: string | Date;
    endDate?: string | Date;
    sortQty?: "asc" | "desc";
    sortOmzet?: "asc" | "desc";
    sortLaba?: "asc" | "desc";
  }): Promise<ResponseDaftarLaporanProdukByKategoriType | null> {
    return StatistikServices.getLaporanPenjualanProdukByKategori(params);
  }
}
