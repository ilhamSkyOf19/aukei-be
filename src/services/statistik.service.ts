import prisma from "../libs/prisma";
import {
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  STATUS_INVENTORI_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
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
  ReturnStatistik,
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
  // statistik
  static async statistik(query: {
    startDate?: string | Date;
    endDate?: string | Date;
  }): Promise<ResponseStatistikType | null> {
    const { startDate, endDate } = query;

    // =========================================================
    // TRANSACTION
    // =========================================================

    const conditional: Prisma.TransactionWhereInput = {
      ...(startDate || endDate
        ? {
            sortDate: {
              ...(startDate && { gte: startDate }),
              ...(endDate && { lte: endDate }),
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

    const result = await prisma.transaction.findMany({
      where: conditional,

      select: {
        id: true,
        totalItem: true,
        totalBayar: true,
        metodePembayaran: true,
        status: true,
        ongkir: true,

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

    // =========================================================
    // TRANSACTION IDS
    // =========================================================
    //
    // Transaksi sudah ditentukan berdasarkan sortDate.
    //
    // Retur nantinya dicari berdasarkan transactionId dari
    // transaksi-transaksi ini.
    //
    // Jadi tanggalReturn TIDAK digunakan sebagai filter di sini.
    //
    // =========================================================

    const transactionIds = result.map((item) => item.id);

    // =========================================================
    // RETURN APPROVED
    // =========================================================
    //
    // Hanya retur APPROVED yang memengaruhi statistik.
    //
    // totalRefundAll:
    //   sumber nilai refund aktual.
    //
    // quantityReturn:
    //   sumber jumlah item yang diretur.
    //
    // Retur diambil berdasarkan transactionId karena statistik
    // penjualan menggunakan transaksi sebagai dasar periode.
    //
    // =========================================================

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

    // =========================================================
    // BARANG KELUAR
    // =========================================================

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

    // =========================================================
    // HELPER PAYMENT
    // =========================================================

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
      if (!tempo) return 0;

      let total = 0;

      for (const installment of tempo.installments) {
        for (const payment of installment.tempoPayments) {
          total += Number(payment.nominal);
        }
      }

      return total;
    };

    // =========================================================
    // AGREGASI RETURN
    // =========================================================

    /**
     * Satu transaksi dapat memiliki beberapa ReturnTransaction.
     *
     * Contoh:
     *
     * Transaction ID = 10
     *
     * Return #1:
     * refund = 30.000
     * qty     = 1
     *
     * Return #2:
     * refund = 20.000
     * qty     = 2
     *
     * Hasil:
     *
     * totalRefund = 50.000
     * totalItemReturn = 3
     */

    const returnByTransaction = new Map<number, ReturnStatistik>();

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

      // -------------------------------------------------------
      // TOTAL REFUND
      // -------------------------------------------------------

      returnStatistic.totalRefund += refund;

      totalRefund += refund;

      // -------------------------------------------------------
      // DETAIL RETURN
      // -------------------------------------------------------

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

    // =========================================================
    // KEUANGAN
    // =========================================================

    let totalKasMasuk = 0;

    // =========================================================
    // TRANSAKSI SELESAI
    // =========================================================

    let totalTransaksiSelesai = 0;

    /**
     * Omzet setelah dikurangi refund aktual.
     */
    let totalOmzetSelesai = 0;

    /**
     * HPP setelah disesuaikan dengan quantity retur.
     */
    let totalModalSelesai = 0;

    /**
     * Item terjual setelah dikurangi item retur.
     */
    let totalItemTerjual = 0;

    const produkIdsSelesaiSet = new Set<number>();

    // =========================================================
    // BOOKING
    // =========================================================

    let totalBookingAktif = 0;
    let totalPotensiOmzetBooking = 0;
    let totalDpBooking = 0;
    let totalSisaTagihanBooking = 0;
    let totalItemBooking = 0;
    let totalOngkir = 0;

    const produkIdsBookingSet = new Set<number>();

    // =========================================================
    // PIUTANG
    // =========================================================

    let totalPiutang = 0;

    // =========================================================
    // SINGLE PASS TRANSACTION
    // =========================================================

    for (const trx of result) {
      const totalBayar = Number(trx.totalBayar);

      // =======================================================
      // PAYMENT TRANSACTION
      // =======================================================

      const transactionPaymentSum = hitungTransactionPayment(
        trx.transactionPayments,
      );

      // =======================================================
      // PAYMENT TEMPO
      // =======================================================

      const tempoPaymentSum = hitungTempoPayment(trx.tempo);

      // =======================================================
      // TOTAL PAYMENT
      // =======================================================

      const totalPembayaran = transactionPaymentSum + tempoPaymentSum;

      // =======================================================
      // KAS MASUK KOTOR
      // =======================================================

      totalKasMasuk += totalPembayaran;

      // =======================================================
      // COMPLETED
      // =======================================================

      if (trx.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        totalTransaksiSelesai += 1;

        // -----------------------------------------------------
        // RETURN TRANSAKSI
        // -----------------------------------------------------

        const retur = returnByTransaction.get(trx.id);

        const totalRefundRetur = retur?.totalRefund ?? 0;

        const totalItemReturn = retur?.totalItemReturn ?? 0;

        const ongkir = Number(trx.ongkir);

        totalOngkir += ongkir;

        // -----------------------------------------------------
        // OMZET BERSIH
        // -----------------------------------------------------

        const omzetNet = Math.max(
          totalBayar - totalRefundRetur - totalOngkir,
          0,
        );

        totalOmzetSelesai += omzetNet;

        // -----------------------------------------------------
        // ITEM TERJUAL BERSIH
        // -----------------------------------------------------

        const totalItemNet = Math.max(trx.totalItem - totalItemReturn, 0);

        totalItemTerjual += totalItemNet;

        // -----------------------------------------------------
        // DETAIL TRANSAKSI
        // -----------------------------------------------------

        for (const detail of trx.details) {
          // ---------------------------------------------------
          // QUANTITY RETURN DETAIL
          // ---------------------------------------------------

          const quantityReturn = retur?.details.get(detail.id) ?? 0;

          // ---------------------------------------------------
          // QUANTITY NET
          // ---------------------------------------------------

          const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

          // ---------------------------------------------------
          // PRODUK TERJUAL
          // ---------------------------------------------------

          if (quantityNet > 0) {
            produkIdsSelesaiSet.add(detail.produkId);
          }

          // ---------------------------------------------------
          // HPP NET
          // ---------------------------------------------------

          const hpp = Number(detail.hpp ?? 0);

          const hppNet =
            detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

          totalModalSelesai += hppNet;
        }
      }

      // =======================================================
      // BOOKING
      // =======================================================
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

      // =======================================================
      // PIUTANG TEMPO
      // =======================================================

      if (trx.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        const retur = returnByTransaction.get(trx.id);

        const totalRefundRetur = retur?.totalRefund ?? 0;

        // -----------------------------------------------------
        // TAGIHAN BERSIH
        // -----------------------------------------------------

        const totalTagihanBersih = Math.max(totalBayar - totalRefundRetur, 0);

        // -----------------------------------------------------
        // PIUTANG
        // -----------------------------------------------------

        totalPiutang += Math.max(totalTagihanBersih - totalPembayaran, 0);
      }
    }

    // =========================================================
    // PRODUK
    // =========================================================

    const totalProdukTerjual = produkIdsSelesaiSet.size;

    const totalProdukBooking = produkIdsBookingSet.size;

    // =========================================================
    // RATA-RATA TRANSAKSI
    // =========================================================

    const rataRataTransaksiSelesai =
      totalTransaksiSelesai > 0 ? totalOmzetSelesai / totalTransaksiSelesai : 0;

    // =========================================================
    // KAS MASUK BERSIH
    // =========================================================
    //
    // Payment masuk
    // -
    // refund aktual
    //

    const totalKasMasukBersih = totalKasMasuk - totalRefund;

    // =========================================================
    // KERUGIAN BARANG KELUAR
    // =========================================================

    let totalKerugianBarangKeluar = 0;

    let totalBarangRusak = 0;
    let totalBarangHilang = 0;

    for (const barang of resultBarangKeluar) {
      totalKerugianBarangKeluar += Number(barang.totalNilai);

      const namaJenis = barang.jenisKeluar.nama.toLowerCase();

      if (namaJenis === "rusak") {
        totalBarangRusak += barang.detailBarangKeluars.reduce((prev, curr) => {
          return prev + curr.jumlahStok;
        }, 0);
      } else if (namaJenis === "hilang") {
        totalBarangHilang += barang.detailBarangKeluars.reduce((prev, curr) => {
          return prev + curr.jumlahStok;
        }, 0);
      }
    }

    // =========================================================
    // TOTAL KERUGIAN
    // =========================================================
    //
    // Kerugian berasal dari:
    //
    // 1. Barang Keluar
    //    - Barang Rusak
    //    - Barang Hilang
    //
    // 2. Stock Opname
    //    - DetailStockOpname.totalKerugian
    //

    const totalKerugian = totalKerugianBarangKeluar;

    // =========================================================
    // LABA BERSIH
    // =========================================================
    //
    // omzet bersih
    // -
    // HPP bersih
    // =
    // laba kotor bersih
    //
    // laba kotor bersih
    // -
    // total kerugian
    // =
    // laba bersih
    //

    const totalLabaKotorSelesai = totalOmzetSelesai - totalModalSelesai;

    const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;

    // =========================================================
    // RESPONSE
    // =========================================================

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
    };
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

    // ---------------------------------------------------------
    // STATUS TEMPO
    // ---------------------------------------------------------

    if (statusTempo) {
      andConditions.push({
        tempo: {
          status: statusTempo,
        },
      });
    }

    // ---------------------------------------------------------
    // METODE PEMBAYARAN
    // ---------------------------------------------------------

    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    // ---------------------------------------------------------
    // STATUS TRANSACTION
    // ---------------------------------------------------------

    if (statusTransaction) {
      andConditions.push({
        status: statusTransaction,
      });
    }

    // ---------------------------------------------------------
    // FILTER TANGGAL
    // ---------------------------------------------------------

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
                not: TRANSACTION_STATUS_TYPE.BOOKING,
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
    // STOCK OPNAME
    // =========================================================
    //
    // Kerugian Stock Opname diambil langsung dari
    // DetailStockOpname.totalKerugian.
    //
    // Field tersebut menjadi single source of truth.
    //
    // =========================================================

    // =========================================================
    // HELPER RETURN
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

      // -------------------------------------------------------
      // TOTAL REFUND
      // -------------------------------------------------------

      statistic.totalRefund += Number(retur.totalRefundAll);

      // -------------------------------------------------------
      // DETAIL RETURN
      // -------------------------------------------------------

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
    //
    // Menggunakan DetailStockOpname.totalKerugian
    // secara langsung.
    //
    // Tidak menghitung ulang:
    //
    // selisih × harga modal
    //
    // karena totalKerugian sudah menjadi hasil akhir
    // dari proses bisnis Stock Opname.
    //
    // =========================================================

    let totalKerugian = 0;

    // =========================================================
    // LABA
    // =========================================================
    //
    // Laba kotor:
    //
    // omzet bersih
    // -
    // HPP bersih
    //
    // Laba bersih:
    //
    // laba kotor
    // -
    // kerugian Stock Opname
    //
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

  // chart omzet
  static async chartOmzet(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =====================================================
        // TRANSACTION
        // =====================================================

        const transactions = await prisma.transaction.findMany({
          where: {
            status: TRANSACTION_STATUS_TYPE.COMPLETED,

            completedAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },

          select: {
            id: true,
            totalBayar: true,
            ongkir: true,
          },
        });

        // =====================================================
        // RETURN APPROVED
        // =====================================================

        const transactionIds = transactions.map(
          (transaction) => transaction.id,
        );

        const returns =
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
        // TOTAL OMZET
        // =====================================================

        const totalOmzet = transactions.reduce((total, transaction) => {
          const totalRefund = refundByTransaction.get(transaction.id) ?? 0;

          const totalOngkir = Number(transaction.ongkir);

          const omzetNet = Math.max(
            Number(transaction.totalBayar) - totalRefund - totalOngkir,
            0,
          );

          return total + omzetNet;
        }, 0);

        return {
          date: period.date,
          value: totalOmzet,
        };
      }),
    );

    return result;
  }

  // chart kas masuk (updated)
  static async chartKasMasuk(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =====================================================
        // TRANSACTION
        // =====================================================

        const transactions = await prisma.transaction.findMany({
          where: {
            status: {
              in: [
                TRANSACTION_STATUS_TYPE.COMPLETED,
                TRANSACTION_STATUS_TYPE.BOOKING,
              ],
            },

            sortDate: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },

          select: {
            id: true,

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
        // RETURN APPROVED
        // =====================================================
        //
        // Retur dicari berdasarkan transactionId.
        //
        // Tidak menggunakan tanggalReturn karena periode chart
        // mengikuti periode transaksi.
        //
        // Hanya retur APPROVED yang memengaruhi kas.
        //
        // =====================================================

        const transactionIds = transactions.map(
          (transaction) => transaction.id,
        );

        const returns =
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
                },
              })
            : [];

        // =====================================================
        // TOTAL REFUND PER TRANSACTION
        // =====================================================
        //
        // Satu transaksi bisa mempunyai beberapa retur.
        //
        // Contoh:
        //
        // return #1 = 50.000
        // return #2 = 25.000
        //
        // total refund = 75.000
        //
        // =====================================================

        const refundByTransaction = new Map<number, number>();

        for (const retur of returns) {
          const currentRefund =
            refundByTransaction.get(retur.transactionId) ?? 0;

          refundByTransaction.set(
            retur.transactionId,
            currentRefund + Number(retur.totalRefundAll),
          );
        }

        // =====================================================
        // HITUNG KAS MASUK
        // =====================================================

        const totalKasMasuk = transactions.reduce((total, transaction) => {
          // -------------------------------------------------
          // TRANSACTION PAYMENT
          // -------------------------------------------------

          const totalTransactionPayment =
            transaction.transactionPayments.reduce(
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
          // TOTAL UANG YANG MASUK
          // -------------------------------------------------

          const totalPembayaran = totalTransactionPayment + totalTempoPayment;

          // -------------------------------------------------
          // REFUND
          // -------------------------------------------------

          const totalRefund = refundByTransaction.get(transaction.id) ?? 0;

          // -------------------------------------------------
          // KAS MASUK BERSIH
          // -------------------------------------------------
          //
          // Payment customer
          // -
          // refund aktual
          //
          // totalRefundAll digunakan karena ini adalah
          // nominal refund aktual setelah kebijakan refund.
          //
          // -------------------------------------------------

          const kasMasukBersih = Math.max(totalPembayaran - totalRefund, 0);

          return total + kasMasukBersih;
        }, 0);

        return {
          date: period.date,
          value: totalKasMasuk,
        };
      }),
    );

    return result;
  }

  // (check)
  static async chartKerugian(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =======================================================
        // BARANG KELUAR
        // =======================================================

        const totalBarangKeluar = await prisma.barangKeluar.aggregate({
          where: {
            status: STATUS_INVENTORI_TYPE.POSTED,

            tanggalKeluar: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },

          _sum: {
            totalNilai: true,
          },
        });

        // =======================================================
        // STOCK OPNAME
        // =======================================================
        //
        // totalKerugian pada DetailStockOpname menjadi
        // single source of truth.
        //
        // Tidak menghitung ulang berdasarkan selisih stok
        // maupun harga modal.
        //
        // =======================================================

        const totalStockOpname = await prisma.stockOpnameDetail.aggregate({
          where: {
            stockOpname: {
              status: STATUS_STOCK_OPNAME_TYPE.APPROVED,

              tanggalOpname: {
                gte: period.startDate,
                lte: period.endDate,
              },
            },
          },

          _sum: {
            totalKerugian: true,
          },
        });

        // =======================================================
        // TOTAL KERUGIAN
        // =======================================================
        //
        // Kerugian =
        //
        // Barang Keluar
        // +
        // Stock Opname
        //

        const totalKerugianBarangKeluar = Number(
          totalBarangKeluar._sum.totalNilai ?? 0,
        );

        const totalKerugianStockOpname = Number(
          totalStockOpname._sum.totalKerugian ?? 0,
        );

        const totalKerugian =
          totalKerugianBarangKeluar + totalKerugianStockOpname;

        return {
          date: period.date,
          value: totalKerugian,
        };
      }),
    );

    return result;
  }

  // chart modal (check)
  static async chartModal(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =========================================================
        // TRANSAKSI COMPLETED
        // =========================================================

        const transactions = await prisma.transaction.findMany({
          where: {
            status: TRANSACTION_STATUS_TYPE.COMPLETED,
            sortDate: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },

          select: {
            id: true,

            details: {
              select: {
                id: true,
                quantity: true,
                hpp: true,
              },
            },
          },
        });

        const transactionIds = transactions.map(
          (transaction) => transaction.id,
        );

        // =========================================================
        // RETURN
        // =========================================================

        const returns =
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
        // MAP RETURN
        // =========================================================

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

        // =========================================================
        // HITUNG HPP NET
        // =========================================================

        let totalModal = 0;

        for (const transaction of transactions) {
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
      }),
    );

    return result;
  }

  // chart laba (updated)
  static async chartLaba(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =========================================================
        // TRANSAKSI COMPLETED
        // =========================================================

        const transactions = await prisma.transaction.findMany({
          where: {
            status: TRANSACTION_STATUS_TYPE.COMPLETED,
            sortDate: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },

          select: {
            id: true,
            totalBayar: true,

            details: {
              select: {
                id: true,
                quantity: true,
                hpp: true,
              },
            },
          },
        });

        const transactionIds = transactions.map((item) => item.id);

        // =========================================================
        // RETURN
        // =========================================================

        const returns =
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
        // AGREGASI RETURN
        // =========================================================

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

        // =========================================================
        // HITUNG OMZET & MODAL NET
        // =========================================================

        let totalOmzetSelesai = 0;
        let totalModalSelesai = 0;

        for (const trx of transactions) {
          const totalBayar = Number(trx.totalBayar);

          const retur = returnByTransaction.get(trx.id);

          const totalRefundRetur = retur?.totalRefund ?? 0;

          // =======================================================
          // OMZET NET
          // =======================================================

          const omzetNet = Math.max(totalBayar - totalRefundRetur, 0);

          totalOmzetSelesai += omzetNet;

          // =======================================================
          // HPP NET
          // =======================================================

          for (const detail of trx.details) {
            const quantityReturn = retur?.details.get(detail.id) ?? 0;

            const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

            const hpp = Number(detail.hpp ?? 0);

            const hppNet =
              detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

            totalModalSelesai += hppNet;
          }
        }

        // =========================================================
        // BARANG KELUAR / KERUGIAN
        // =========================================================

        const resultBarangKeluar = await prisma.barangKeluar.aggregate({
          _sum: {
            totalNilai: true,
          },

          where: {
            status: STATUS_INVENTORI_TYPE.POSTED,
            tanggalKeluar: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },
        });

        const totalKerugian = Number(resultBarangKeluar._sum.totalNilai ?? 0);

        // =========================================================
        // LABA
        // =========================================================

        const totalLabaKotorSelesai = totalOmzetSelesai - totalModalSelesai;

        const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;

        return {
          date: period.date,
          value: totalLabaSelesai,
        };
      }),
    );

    return result;
  }

  // chart produk
  static async chartProduk(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const result = await prisma.transactionDetail.findMany({
          where: {
            transaction: {
              status: TRANSACTION_STATUS_TYPE.COMPLETED,
              completedAt: {
                gte: period.startDate,
                lte: period.endDate,
              },
            },
          },
        });

        const produkUniqe = [...new Set(result.map((item) => item.produkId))];

        return {
          date: period.date,
          value: produkUniqe.length,
        };
      }),
    );

    return result;
  }

  // chart barang rusak
  static async chartBarangRusak(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const barangKeluar = await prisma.barangKeluar.findMany({
          where: {
            createdAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
            jenisKeluar: {
              nama: {
                equals: "rusak",
              },
            },
          },
          select: {
            detailBarangKeluars: {
              select: {
                jumlahStok: true,
              },
            },
          },
        });

        const total = barangKeluar.reduce((total, barang) => {
          return (
            total +
            barang.detailBarangKeluars.reduce(
              (subtotal, detail) => subtotal + detail.jumlahStok,
              0,
            )
          );
        }, 0);

        return {
          date: period.date,
          value: total,
        };
      }),
    );

    return result;
  }
  // chart barang hilang
  static async chartBarangHilang(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const barangKeluar = await prisma.barangKeluar.findMany({
          where: {
            createdAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
            jenisKeluar: {
              nama: {
                equals: "hilang",
              },
            },
          },
          select: {
            detailBarangKeluars: {
              select: {
                jumlahStok: true,
              },
            },
          },
        });

        const total = barangKeluar.reduce((total, barang) => {
          return (
            total +
            barang.detailBarangKeluars.reduce(
              (subtotal, detail) => subtotal + detail.jumlahStok,
              0,
            )
          );
        }, 0);

        return {
          date: period.date,
          value: total,
        };
      }),
    );

    return result;
  }

  // chart item
  static async chartItem(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =========================================================
        // TRANSAKSI COMPLETED
        // =========================================================

        const transactions = await prisma.transaction.findMany({
          where: {
            status: TRANSACTION_STATUS_TYPE.COMPLETED,
            sortDate: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },

          select: {
            id: true,
            totalItem: true,
          },
        });

        const transactionIds = transactions.map(
          (transaction) => transaction.id,
        );

        // =========================================================
        // RETURN
        // =========================================================

        const returns =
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
                  details: {
                    select: {
                      quantityReturn: true,
                    },
                  },
                },
              })
            : [];

        // =========================================================
        // HITUNG TOTAL ITEM RETURN
        // =========================================================

        const returnByTransaction = new Map<number, number>();

        for (const retur of returns) {
          const totalItemReturn = retur.details.reduce(
            (total, detail) => total + detail.quantityReturn,
            0,
          );

          returnByTransaction.set(
            retur.transactionId,
            (returnByTransaction.get(retur.transactionId) ?? 0) +
              totalItemReturn,
          );
        }

        // =========================================================
        // HITUNG ITEM NET
        // =========================================================

        let totalItem = 0;

        for (const transaction of transactions) {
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
      }),
    );

    return result;
  }

  // chart metode pembayaran
  static async chartMetodePembayaran(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartMetodePembayaranType[] | null> {
    const result = await prisma.transaction.groupBy({
      by: ["metodePembayaran"],
      where: {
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

    const totalTransaksi = result.reduce(
      (total, item) => total + item._count.id,
      0,
    );

    const countMap = new Map(
      result.map((item) => [item.metodePembayaran, item._count.id]),
    );

    const finalResult = PAYMENT_METHODS.map((item) => {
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

    console.log("final", finalResult);

    return finalResult.map((item) => ({
      label: item.label,
      value: item.value,
      persentase: item.persentase,
    }));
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
    const {
      page = 1,
      limit = 10,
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

    const transactionIds = transactions.map((item) => item.id);

    const returns =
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
      : sortedData.slice(
          (currentPage - 1) * limit,

          currentPage * limit,
        );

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
      limit = 10,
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

    let totalStok = 0;
    let totalModal = 0;
    let totalEstimasiOmzet = 0;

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

      // ----- GLOBAL -----

      totalStok += produk.stok;
      totalModal += modalProduk;
      totalEstimasiOmzet += estimasiOmzetProduk;

      // ----- KATEGORI -----

      const existing = kategoriMap.get(produk.kategoriId);

      if (existing) {
        existing.totalStok += produk.stok;
        existing.totalEstimasiOmzet += estimasiOmzetProduk;
        existing.totalProduk += 1;
      } else {
        kategoriMap.set(produk.kategoriId, {
          kategoriId: produk.kategoriId,
          namaKategori: produk.kategori.nama,
          totalStok: produk.stok,
          totalEstimasiOmzet: estimasiOmzetProduk,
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
    const { startDate, endDate, sortQty, sortOmzet, sortLaba } = query;

    // =========================================================
    // TRANSACTION
    // =========================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,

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

    // =========================================================
    // RETURN
    // =========================================================

    const transactionIds = transactions.map((transaction) => transaction.id);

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

    /**
     * Return di-group berdasarkan:
     *
     * transactionId
     *    -> transactionDetailId
     *
     * Digunakan untuk menghitung quantity net
     * dan alokasi refund ke masing-masing detail.
     */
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

    // =========================================================
    // KATEGORI MAP
    // =========================================================

    const kategoriMap = new Map<
      number,
      {
        kategoriId: number;
        namaKategori: string;

        /**
         * Digunakan untuk menghitung jumlah produk unik
         * yang benar-benar terjual pada kategori tersebut.
         */
        produkIds: Set<number>;

        totalQtyTerjual: number;
        totalOmzet: number;
        totalLaba: number;
      }
    >();

    /**
     * Global Set untuk total produk unik yang terjual.
     */
    const produkIdsTerjual = new Set<number>();

    // =========================================================
    // AGGREGATION
    // =========================================================

    for (const transaction of transactions) {
      const returnTransaction = returnByTransaction.get(transaction.id);

      for (const detail of transaction.details) {
        const kategori = detail.produk.kategori;

        // Produk tanpa kategori tidak masuk laporan kategori.
        if (!kategori) {
          continue;
        }

        const returnDetail = returnTransaction?.details.get(detail.id);

        const quantityReturn = returnDetail?.quantityReturn ?? 0;

        /**
         * Quantity yang benar-benar terjual.
         */
        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        /**
         * Kalau seluruh quantity diretur,
         * detail tidak dihitung sebagai penjualan.
         */
        if (quantityNet <= 0) {
          continue;
        }

        // =====================================================
        // OMZET
        // =====================================================

        const subtotal = Number(detail.subtotal);

        const totalRefund = Number(returnDetail?.totalRefundDetail ?? 0);

        const omzetNet = Math.max(subtotal - totalRefund, 0);

        // =====================================================
        // HPP
        // =====================================================

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        // =====================================================
        // LABA
        // =====================================================

        const labaNet = omzetNet - hppNet;

        // =====================================================
        // SET PRODUK
        // =====================================================

        produkIdsTerjual.add(detail.produkId);

        // =====================================================
        // MAP KATEGORI
        // =====================================================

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

    // =========================================================
    // MAPPING RESPONSE KATEGORI
    // =========================================================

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

    // =========================================================
    // SORT
    // =========================================================

    /**
     * Jika sortQty dan sortOmzet sama-sama dikirim,
     * sortQty memiliki prioritas.
     *
     * Ini mengikuti pola sorting statistikTopProduk().
     */
    const sortedKategori = kategori.sort((a, b) => {
      // Sort berdasarkan quantity
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQtyTerjual - a.totalQtyTerjual
          : a.totalQtyTerjual - b.totalQtyTerjual;
      }

      // Sort berdasarkan omzet
      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      // Sort berdasarkan laba
      if (sortLaba) {
        return sortLaba === "desc"
          ? b.totalLaba - a.totalLaba
          : a.totalLaba - b.totalLaba;
      }

      // Default: quantity terbesar
      return b.totalQtyTerjual - a.totalQtyTerjual;
    });

    // =========================================================
    // TOTAL
    // =========================================================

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

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      totalProdukTerjual: produkIdsTerjual.size,

      totalQtyTerjual,

      totalLaba,

      totalOmzet,

      kategori: sortedKategori,
    };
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
    const { kategoriId, startDate, endDate, sortQty, sortOmzet, sortLaba } =
      params;

    // =========================================================
    // TRANSACTION
    // =========================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,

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

    // Tidak ada transaksi
    if (transactions.length === 0) {
      return null;
    }

    // =========================================================
    // RETURN
    // =========================================================

    const transactionIds = transactions.map((transaction) => transaction.id);

    const returns = await prisma.returnTransaction.findMany({
      where: {
        status: RETURN_STATUS.APPROVED,

        transactionId: {
          in: transactionIds,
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

    // =========================================================
    // RETURN MAP
    // =========================================================

    /**
     * Struktur:
     *
     * transactionId
     *    ↓
     * Map<transactionDetailId, returnDetail>
     *
     * Digunakan supaya ketika melakukan mapping transaksi,
     * kita bisa langsung mencari retur berdasarkan detail.id.
     */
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

    // =========================================================
    // PRODUK MAP
    // =========================================================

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

    // =========================================================
    // MAPPING TRANSACTION
    // =========================================================

    for (const transaction of transactions) {
      const returnDetails = returnByTransaction.get(transaction.id);

      for (const detail of transaction.details) {
        const produk = detail.produk;

        // -----------------------------------------------------
        // RETURN
        // -----------------------------------------------------

        const returnDetail = returnDetails?.get(detail.id);

        const quantityReturn = returnDetail?.quantityReturn ?? 0;

        const totalRefund = returnDetail?.totalRefund ?? 0;

        // -----------------------------------------------------
        // QUANTITY NET
        // -----------------------------------------------------

        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        // Jika seluruh barang diretur,
        // tidak perlu masuk ke laporan penjualan.
        if (quantityNet <= 0) {
          continue;
        }

        // -----------------------------------------------------
        // OMZET NET
        // -----------------------------------------------------

        const omzetNet = Math.max(Number(detail.subtotal) - totalRefund, 0);

        // -----------------------------------------------------
        // HPP NET
        // -----------------------------------------------------

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        // -----------------------------------------------------
        // LABA NET
        // -----------------------------------------------------

        const labaNet = omzetNet - hppNet;

        // -----------------------------------------------------
        // PRODUK MAP
        // -----------------------------------------------------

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

    // =========================================================
    // PRODUK
    // =========================================================

    const produk: ResponseDaftarLaporanProdukDetailByKategoriType[] = [
      ...produkMap.values(),
    ];

    // Jika tidak ada produk yang benar-benar terjual
    // setelah dikurangi retur.
    if (produk.length === 0) {
      return null;
    }

    // =========================================================
    // SORT
    // =========================================================

    produk.sort((a, b) => {
      // Prioritas 1: Quantity
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQtyTerjual - a.totalQtyTerjual
          : a.totalQtyTerjual - b.totalQtyTerjual;
      }

      // Prioritas 2: Omzet
      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      // Prioritas 3: Laba
      if (sortLaba) {
        return sortLaba === "desc"
          ? b.totalLaba - a.totalLaba
          : a.totalLaba - b.totalLaba;
      }

      // Default
      return b.totalQtyTerjual - a.totalQtyTerjual;
    });

    // =========================================================
    // GLOBAL KATEGORI
    // =========================================================

    const totalQtyTerjual = produk.reduce(
      (total, item) => total + item.totalQtyTerjual,
      0,
    );

    const totalOmzet = produk.reduce(
      (total, item) => total + item.totalOmzet,
      0,
    );

    const totalLaba = produk.reduce((total, item) => total + item.totalLaba, 0);

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      totalQtyTerjual,
      totalOmzet,
      totalLaba,
      produk,
    };
  }
}
