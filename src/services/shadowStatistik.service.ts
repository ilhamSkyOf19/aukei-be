import {
  ResponseChartType,
  ResponseDaftarLaporanProdukByKategoriType,
  ResponseDaftarLaporanProdukDetailByKategoriType,
  ResponseLaporanProdukByKategoriType,
  ResponseLaporanProdukDetailByKategoriType,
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
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import prisma from "../libs/prisma";
import { Decimal } from "@prisma/client/runtime/client";
import { ResponseStatistikTempo } from "../models/tempo.model";
import { getChartPeriods } from "../helpers/helpers";
import { PaginationType } from "../models/pagination.model";
import { generateImgUrl } from "../utils/utils";

export class ShadowStatistikServices {
  // tempo statistik
  static async tempoStatistik(params: {
    pelangganId?: number;
    shadowFeatureId: number;
  }): Promise<ResponseStatistikTempo> {
    const result = await prisma.shadowTempo.findMany({
      where: {
        ...(params.shadowFeatureId !== undefined && {
          shadowTransaction: {
            shadowFeatureId: params.shadowFeatureId,
          },
        }),

        ...(params.pelangganId !== undefined && {
          shadowTransaction: {
            ...(params.shadowFeatureId !== undefined && {
              shadowFeatureId: params.shadowFeatureId,
            }),

            transaction: {
              pelangganId: params.pelangganId,
            },
          },
        }),
      },

      select: {
        shadowTransaction: {
          select: {
            transaction: {
              select: {
                pelangganId: true,
              },
            },
          },
        },

        installments: {
          select: {
            status: true,
            shadowNominal: true,

            payments: {
              select: {
                shadowNominal: true,
                metodePembayaran: true,
              },
            },
          },
        },
      },
    });

    // =========================================================
    // TOTAL PELANGGAN
    // =========================================================

    const totalPelanggan = new Set(
      result.map((item) => item.shadowTransaction.transaction.pelangganId),
    ).size;

    // =========================================================
    // TOTAL TRANSAKSI KREDIT
    // =========================================================

    const totalTransaksiKredit = result.length;

    // =========================================================
    // INSTALLMENTS
    // =========================================================

    const installments = result.flatMap((shadowTempo) =>
      shadowTempo.installments.map((installment) => {
        const totalDibayar = installment.payments.reduce(
          (sum, payment) => sum + Number(payment.shadowNominal),
          0,
        );

        const nominal = Number(installment.shadowNominal);

        return {
          status: installment.status,

          nominal,

          totalDibayar,

          sisa: Math.max(0, nominal - totalDibayar),
        };
      }),
    );

    // =========================================================
    // TOTAL TAGIHAN SELESAI
    // =========================================================

    const totalTagihanSelesai = installments.reduce(
      (sum, item) => sum + item.totalDibayar,
      0,
    );

    // =========================================================
    // TOTAL TAGIHAN BELUM SELESAI
    // =========================================================

    const totalTagihanBelumSelesai = installments.reduce(
      (sum, item) => sum + item.sisa,
      0,
    );

    // =========================================================
    // TOTAL TAGIHAN JATUH TEMPO
    // =========================================================

    const totalTagihanJatuhTempo = installments.reduce(
      (sum, item) =>
        item.status === INSTALLMENT_STATUS_TYPE.OVERDUE ? sum + item.sisa : sum,
      0,
    );

    // =========================================================
    // RESPONSE
    // =========================================================

    return {
      totalPelanggan,

      totalTransaksiKredit,

      totalTagihanBelumSelesai,

      totalTagihanSelesai,

      totalTagihanJatuhTempo,
    };
  }
  // statistik
  static async statistik(query: {
    startDate?: string | Date;
    endDate?: string | Date;
    shadowFeatureId: number;
  }): Promise<ResponseStatistikType | null> {
    const { startDate, endDate, shadowFeatureId } = query;

    const DEBUG = true;

    // =========================================================
    // SHADOW TRANSACTION WHERE
    // =========================================================
    //
    // PENTING:
    // transaction hanya boleh satu kali.
    //
    // Sebelumnya transaction ditulis dua kali sehingga
    // filter sortDate tertimpa oleh filter status.
    //
    // =========================================================

    const conditional: Prisma.ShadowTransactionWhereInput = {
      shadowFeatureId,

      transaction: {
        status: {
          in: [
            TRANSACTION_STATUS_TYPE.COMPLETED,
            TRANSACTION_STATUS_TYPE.BOOKING,
          ],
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
      },
    };

    // =========================================================
    // SHADOW TRANSACTION
    // =========================================================

    const result = await prisma.shadowTransaction.findMany({
      where: conditional,

      select: {
        id: true,
        transactionId: true,

        originalTotalBayar: true,

        shadowTotalBayar: true,

        shadowTotalDiBayar: true,

        shadowTotalDiskon: true,

        transaction: {
          select: {
            id: true,
            totalItem: true,
            metodePembayaran: true,
            status: true,
            ongkir: true,

            details: {
              select: {
                id: true,
                produkId: true,
                quantity: true,
              },
            },
          },
        },

        details: {
          select: {
            id: true,

            // PENTING
            // ID TransactionDetail asli.
            transactionDetailId: true,

            produkId: true,
            quantity: true,
            hpp: true,
            shadowSubtotal: true,
            shadowLaba: true,
          },
        },

        tempo: {
          select: {
            shadowTotalTagihan: true,
            shadowUangMuka: true,

            installments: {
              select: {
                payments: {
                  select: {
                    shadowNominal: true,
                  },
                },
              },
            },
          },
        },

        payments: {
          select: {
            id: true,

            shadowNominal: true,
            shadowDibayar: true,
            shadowKembalian: true,

            jenis: true,
            metodePembayaran: true,
          },
        },
      },
    });

    // =========================================================
    // DEBUG RESULT
    // =========================================================

    // =========================================================
    // TRANSACTION IDS
    // =========================================================

    const transactionIds = result.map((item) => item.transactionId);

    // =========================================================
    // RETURN APPROVED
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
    // HELPER TRANSACTION PAYMENT
    // =========================================================

    const hitungTransactionPayment = (
      payments: {
        shadowNominal: Decimal;
      }[],
    ): number => {
      let total = 0;

      for (const payment of payments) {
        total += Number(payment.shadowNominal);
      }

      return total;
    };

    // =========================================================
    // HELPER TEMPO PAYMENT
    // =========================================================

    const hitungTempoPayment = (
      tempo: {
        installments: {
          payments: {
            shadowNominal: Decimal;
          }[];
        }[];
      } | null,
    ): number => {
      if (!tempo) return 0;

      let total = 0;

      for (const installment of tempo.installments) {
        for (const payment of installment.payments) {
          total += Number(payment.shadowNominal);
        }
      }

      return total;
    };

    // =========================================================
    // MAP SHADOW TRANSACTION
    // =========================================================

    const shadowTransactionMap = new Map<
      number,
      {
        paymentFactor: number;
        totalItem: number;
      }
    >();

    for (const trx of result) {
      const originalTotalBayar = Number(trx.originalTotalBayar);

      const shadowTotalBayar = Number(trx.shadowTotalBayar);

      const paymentFactor =
        originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

      shadowTransactionMap.set(trx.transactionId, {
        paymentFactor,
        totalItem: trx.transaction.totalItem,
      });
    }

    // =========================================================
    // AGREGASI RETURN
    // =========================================================

    const returnByTransaction = new Map<number, ReturnStatistik>();

    let totalRefund = 0;

    let totalItemDiretur = 0;

    for (const retur of resultReturn) {
      const transactionShadow = shadowTransactionMap.get(retur.transactionId);

      const paymentFactor = transactionShadow?.paymentFactor ?? 0;

      const originalRefund = Number(retur.totalRefundAll);

      const shadowRefund = originalRefund * paymentFactor;

      const existing = returnByTransaction.get(retur.transactionId);

      const returnStatistic = existing ?? {
        totalRefund: 0,
        totalItemReturn: 0,
        details: new Map<number, number>(),
      };

      // =======================================================
      // TOTAL REFUND
      // =======================================================

      returnStatistic.totalRefund += shadowRefund;

      totalRefund += shadowRefund;

      // =======================================================
      // DETAIL RETURN
      // =======================================================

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
    // COMPLETED
    // =========================================================

    let totalTransaksiSelesai = 0;

    let totalOmzetSelesai = 0;

    let totalModalSelesai = 0;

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
    // SINGLE PASS
    // =========================================================

    for (const trx of result) {
      const transactionId = trx.transactionId;

      const totalBayar = Number(trx.shadowTotalBayar);

      const ongkir = Number(trx.transaction.ongkir ?? 0);

      // =======================================================
      // TRANSACTION PAYMENT
      // =======================================================

      const transactionPaymentSum = hitungTransactionPayment(trx.payments);

      // =======================================================
      // TEMPO PAYMENT
      // =======================================================

      const tempoPaymentSum = hitungTempoPayment(trx.tempo);

      // =======================================================
      // TOTAL PAYMENT
      // =======================================================

      const totalPembayaran = transactionPaymentSum + tempoPaymentSum;

      // =======================================================
      // DEBUG PAYMENT
      // =======================================================

      // =======================================================
      // KAS MASUK KOTOR
      // =======================================================

      totalKasMasuk += totalPembayaran;

      // =======================================================
      // COMPLETED
      // =======================================================

      if (trx.transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        totalTransaksiSelesai += 1;

        // -----------------------------------------------------
        // RETURN
        // -----------------------------------------------------

        const retur = returnByTransaction.get(transactionId);

        const totalRefundRetur = retur?.totalRefund ?? 0;

        const totalItemReturn = retur?.totalItemReturn ?? 0;

        // -----------------------------------------------------
        // ONGKIR
        // -----------------------------------------------------

        totalOngkir += ongkir;

        // -----------------------------------------------------
        // OMZET NET
        // -----------------------------------------------------

        const omzetNet = Math.max(totalBayar - totalRefundRetur - ongkir, 0);

        totalOmzetSelesai += omzetNet;

        // -----------------------------------------------------
        // ITEM TERJUAL
        // -----------------------------------------------------

        const totalItemNet = Math.max(
          trx.transaction.totalItem - totalItemReturn,
          0,
        );

        totalItemTerjual += totalItemNet;

        // -----------------------------------------------------
        // DETAIL
        // -----------------------------------------------------

        for (const detail of trx.details) {
          // ===================================================
          // PENTING
          //
          // Gunakan transactionDetailId,
          // BUKAN ShadowTransactionDetail.id
          // ===================================================

          const quantityReturn =
            retur?.details.get(detail.transactionDetailId) ?? 0;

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

      // =======================================================
      // BOOKING
      // =======================================================
      else if (trx.transaction.status === TRANSACTION_STATUS_TYPE.BOOKING) {
        totalBookingAktif += 1;

        totalPotensiOmzetBooking += totalBayar;

        totalDpBooking += transactionPaymentSum;

        totalSisaTagihanBooking += Math.max(
          totalBayar - transactionPaymentSum,
          0,
        );

        totalItemBooking += trx.transaction.totalItem;

        for (const detail of trx.transaction.details) {
          produkIdsBookingSet.add(detail.produkId);
        }
      }

      // =======================================================
      // PIUTANG TEMPO
      // =======================================================

      if (trx.transaction.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        const retur = returnByTransaction.get(transactionId);

        const totalRefundRetur = retur?.totalRefund ?? 0;

        const totalTagihanBersih = Math.max(totalBayar - totalRefundRetur, 0);

        const piutang = Math.max(totalTagihanBersih - totalPembayaran, 0);

        totalPiutang += piutang;
      }
    }

    // =========================================================
    // PRODUK
    // =========================================================

    const totalProdukTerjual = produkIdsSelesaiSet.size;

    const totalProdukBooking = produkIdsBookingSet.size;

    // =========================================================
    // RATA-RATA
    // =========================================================

    const rataRataTransaksiSelesai =
      totalTransaksiSelesai > 0 ? totalOmzetSelesai / totalTransaksiSelesai : 0;

    // =========================================================
    // KAS MASUK BERSIH
    // =========================================================

    const totalKasMasukBersih = totalKasMasuk - totalRefund;

    // =========================================================
    // BARANG KELUAR
    // =========================================================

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

    // =========================================================
    // TOTAL KERUGIAN
    // =========================================================

    const totalKerugian = totalKerugianBarangKeluar;

    // =========================================================
    // LABA
    // =========================================================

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

  // chert omzet
  static async chartOmzet(
    startDate: Date,
    endDate: Date,
    shadowFeatureId: number,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =====================================================
        // SHADOW TRANSACTION
        // =====================================================

        const shadowTransactions = await prisma.shadowTransaction.findMany({
          where: {
            shadowFeatureId,

            transaction: {
              status: TRANSACTION_STATUS_TYPE.COMPLETED,

              completedAt: {
                gte: period.startDate,
                lte: period.endDate,
              },
            },
          },

          select: {
            id: true,
            transactionId: true,

            originalTotalBayar: true,
            shadowTotalBayar: true,

            transaction: {
              select: {
                ongkir: true,
              },
            },
          },
        });

        // =====================================================
        // RETURN APPROVED
        // =====================================================

        const transactionIds = shadowTransactions.map(
          (shadowTransaction) => shadowTransaction.transactionId,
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

        const totalOmzet = shadowTransactions.reduce(
          (total, shadowTransaction) => {
            const totalRefund =
              refundByTransaction.get(shadowTransaction.transactionId) ?? 0;

            const totalOngkir = Number(shadowTransaction.transaction.ongkir);

            const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar);

            const omzetNet = Math.max(
              shadowTotalBayar - totalRefund - totalOngkir,
              0,
            );

            return total + omzetNet;
          },
          0,
        );

        return {
          date: period.date,
          value: totalOmzet,
        };
      }),
    );

    return result;
  }

  // chart kas masuk
  static async chartKasMasuk(
    startDate: Date,
    endDate: Date,
    shadowFeatureId: number,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =====================================================
        // SHADOW TRANSACTION
        // =====================================================

        const shadowTransactions = await prisma.shadowTransaction.findMany({
          where: {
            shadowFeatureId,

            transaction: {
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
          },

          select: {
            id: true,
            transactionId: true,

            // =================================================
            // PAYMENT TRANSAKSI
            // =================================================

            payments: {
              select: {
                shadowNominal: true,
              },
            },

            // =================================================
            // PAYMENT TEMPO
            // =================================================

            tempo: {
              select: {
                installments: {
                  select: {
                    payments: {
                      select: {
                        shadowNominal: true,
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

        const transactionIds = shadowTransactions.map(
          (item) => item.transactionId,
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
        // REFUND PER TRANSACTION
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
        // TOTAL KAS MASUK
        // =====================================================

        const totalKasMasuk = shadowTransactions.reduce(
          (total, shadowTransaction) => {
            // ===================================================
            // PAYMENT TRANSAKSI
            // ===================================================

            const totalTransactionPayment = shadowTransaction.payments.reduce(
              (paymentTotal, payment) =>
                paymentTotal + Number(payment.shadowNominal),
              0,
            );

            // ===================================================
            // PAYMENT TEMPO
            // ===================================================

            const totalTempoPayment =
              shadowTransaction.tempo?.installments.reduce(
                (installmentTotal, installment) =>
                  installmentTotal +
                  installment.payments.reduce(
                    (paymentTotal, payment) =>
                      paymentTotal + Number(payment.shadowNominal),
                    0,
                  ),
                0,
              ) ?? 0;

            // ===================================================
            // TOTAL PAYMENT
            // ===================================================

            const totalPembayaran = totalTransactionPayment + totalTempoPayment;

            // ===================================================
            // REFUND ASLI
            // ===================================================

            const totalRefund =
              refundByTransaction.get(shadowTransaction.transactionId) ?? 0;

            // ===================================================
            // KAS MASUK BERSIH
            // ===================================================

            const kasMasukBersih = Math.max(totalPembayaran - totalRefund, 0);

            return total + kasMasukBersih;
          },
          0,
        );

        return {
          date: period.date,
          value: totalKasMasuk,
        };
      }),
    );

    return result;
  }

  // chart modal
  static async chartModal(
    startDate: Date,
    endDate: Date,
    shadowFeatureId: number,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =====================================================
        // SHADOW TRANSACTION
        // =====================================================

        const shadowTransactions = await prisma.shadowTransaction.findMany({
          where: {
            shadowFeatureId,

            transaction: {
              status: TRANSACTION_STATUS_TYPE.COMPLETED,

              sortDate: {
                gte: period.startDate,
                lte: period.endDate,
              },
            },
          },

          select: {
            transactionId: true,

            details: {
              select: {
                transactionDetailId: true,
                quantity: true,
                hpp: true,
              },
            },
          },
        });

        // =====================================================
        // RETURN
        // =====================================================

        const transactionIds = shadowTransactions.map(
          (item) => item.transactionId,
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
        // HITUNG MODAL NET
        // =====================================================

        let totalModal = 0;

        for (const shadowTransaction of shadowTransactions) {
          const returnDetails = returnByTransaction.get(
            shadowTransaction.transactionId,
          );

          for (const detail of shadowTransaction.details) {
            const quantityReturn =
              returnDetails?.get(detail.transactionDetailId) ?? 0;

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

  // chart laba
  static async chartLaba(
    startDate: Date,
    endDate: Date,
    shadowFeatureId: number,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        // =====================================================
        // SHADOW TRANSACTION
        // =====================================================

        const shadowTransactions = await prisma.shadowTransaction.findMany({
          where: {
            shadowFeatureId,

            transaction: {
              status: TRANSACTION_STATUS_TYPE.COMPLETED,

              sortDate: {
                gte: period.startDate,
                lte: period.endDate,
              },
            },
          },

          select: {
            transactionId: true,

            originalTotalBayar: true,
            shadowTotalBayar: true,

            details: {
              select: {
                transactionDetailId: true,
                quantity: true,
                hpp: true,
              },
            },
          },
        });

        // =====================================================
        // RETURN
        // =====================================================

        const transactionIds = shadowTransactions.map(
          (item) => item.transactionId,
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

          // ---------------------------------------------------
          // REFUND ASLI
          // ---------------------------------------------------

          returnStatistic.totalRefund += Number(retur.totalRefundAll);

          // ---------------------------------------------------
          // QUANTITY RETURN
          // ---------------------------------------------------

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
        // HITUNG OMZET & MODAL NET
        // =====================================================

        let totalOmzetSelesai = 0;
        let totalModalSelesai = 0;

        for (const shadowTransaction of shadowTransactions) {
          const originalTotalBayar = Number(
            shadowTransaction.originalTotalBayar,
          );

          const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar);

          // ---------------------------------------------------
          // SHADOW FACTOR
          // ---------------------------------------------------

          const paymentFactor =
            originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

          // ---------------------------------------------------
          // RETURN
          // ---------------------------------------------------

          const retur = returnByTransaction.get(
            shadowTransaction.transactionId,
          );

          // ---------------------------------------------------
          // SHADOW REFUND
          // ---------------------------------------------------

          const originalRefund = retur?.totalRefund ?? 0;

          const shadowRefund = originalRefund * paymentFactor;

          // ---------------------------------------------------
          // OMZET NET
          // ---------------------------------------------------

          const omzetNet = Math.max(shadowTotalBayar - shadowRefund, 0);

          totalOmzetSelesai += omzetNet;

          // ---------------------------------------------------
          // HPP NET
          // ---------------------------------------------------

          for (const detail of shadowTransaction.details) {
            const quantityReturn =
              retur?.details.get(detail.transactionDetailId) ?? 0;

            const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

            const hpp = Number(detail.hpp ?? 0);

            const hppNet =
              detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

            totalModalSelesai += hppNet;
          }
        }

        // =====================================================
        // BARANG KELUAR / KERUGIAN
        // =====================================================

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

        // =====================================================
        // LABA
        // =====================================================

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

  static async statistikTopPelanggan(
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      shadowFeatureId: number;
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
      shadowFeatureId,
      sortTotalNilaiTransaksi,
      sortTotalTransaksi,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    // =========================================================
    // SHADOW TRANSACTION
    // =========================================================

    const conditional: Prisma.ShadowTransactionWhereInput = {
      shadowFeatureId,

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
      },
    };

    const shadowTransactions = await prisma.shadowTransaction.findMany({
      where: conditional,

      select: {
        id: true,

        transactionId: true,

        originalTotalBayar: true,

        shadowTotalBayar: true,

        transaction: {
          select: {
            pelangganId: true,
          },
        },
      },
    });

    // =========================================================
    // RETURN APPROVED
    // =========================================================

    const transactionIds = shadowTransactions.map((item) => item.transactionId);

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

    for (const shadowTransaction of shadowTransactions) {
      const pelangganId = shadowTransaction.transaction.pelangganId;

      if (!pelangganId) {
        continue;
      }

      // =======================================================
      // SHADOW TOTAL BAYAR
      // =======================================================

      const originalTotalBayar = Number(shadowTransaction.originalTotalBayar);

      const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar);

      // =======================================================
      // PAYMENT FACTOR
      // =======================================================

      const paymentFactor =
        originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

      // =======================================================
      // REFUND
      // =======================================================

      const originalRefund =
        refundByTransaction.get(shadowTransaction.transactionId) ?? 0;

      const shadowRefund = originalRefund * paymentFactor;

      // =======================================================
      // NILAI TRANSAKSI SHADOW
      // =======================================================

      const totalNilaiTransaksi = Math.max(shadowTotalBayar - shadowRefund, 0);

      // =======================================================
      // AGREGASI
      // =======================================================

      const existing = pelangganMap.get(pelangganId);

      if (existing) {
        existing.totalTransaksi += 1;

        existing.totalNilaiTransaksi += totalNilaiTransaksi;
      } else {
        pelangganMap.set(pelangganId, {
          pelangganId,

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

  static async statistikTopProduk(
    query: Pick<PaginationType, "limit" | "page" | "search"> & {
      startDate?: Date;
      endDate?: Date;
      kategori?: number;
      shadowFeatureId: number;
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
      shadowFeatureId,
      sortQty,
      sortOmzet,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    // =========================================================
    // FILTER SHADOW TRANSACTION DETAIL
    // =========================================================

    const conditional: Prisma.ShadowTransactionDetailWhereInput = {
      shadowTransaction: {
        shadowFeatureId,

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
      },
    };

    // =========================================================
    // SHADOW TRANSACTION DETAIL
    // =========================================================

    const shadowTransactionDetails =
      await prisma.shadowTransactionDetail.findMany({
        where: conditional,

        select: {
          id: true,

          transactionDetailId: true,

          produkId: true,

          quantity: true,

          shadowSubtotal: true,

          shadowTransaction: {
            select: {
              transactionId: true,

              originalTotalBayar: true,

              shadowTotalBayar: true,
            },
          },
        },
      });

    if (shadowTransactionDetails.length === 0) {
      return null;
    }

    // =========================================================
    // PRODUK
    //
    // Filter search dan kategori dilakukan di tabel Produk
    // karena ShadowTransactionDetail tidak mempunyai relation
    // langsung ke Produk.
    // =========================================================

    const produkIdsFromDetail = [
      ...new Set(shadowTransactionDetails.map((item) => item.produkId)),
    ];

    const produkKategori = await prisma.produk.findMany({
      where: {
        id: {
          in: produkIdsFromDetail,
        },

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

    // =========================================================
    // PRODUK IDS YANG LOLOS FILTER
    // =========================================================

    const filteredProdukIds = new Set(
      produkKategori.map((produk) => produk.id),
    );

    // =========================================================
    // FILTER SHADOW DETAIL BERDASARKAN PRODUK
    // =========================================================

    const filteredShadowTransactionDetails = shadowTransactionDetails.filter(
      (detail) => filteredProdukIds.has(detail.produkId),
    );

    if (filteredShadowTransactionDetails.length === 0) {
      return null;
    }

    // =========================================================
    // TRANSACTION IDS
    // =========================================================

    const transactionIds = [
      ...new Set(
        filteredShadowTransactionDetails.map(
          (item) => item.shadowTransaction.transactionId,
        ),
      ),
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

    // =========================================================
    // AGREGASI RETURN
    // =========================================================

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
      let statistic = returnByTransaction.get(retur.transactionId);

      if (!statistic) {
        statistic = {
          totalRefund: 0,

          totalRefundDetailAll: 0,

          details: new Map(),
        };

        returnByTransaction.set(retur.transactionId, statistic);
      }

      // =======================================================
      // TOTAL REFUND
      // =======================================================

      statistic.totalRefund += Number(retur.totalRefundAll);

      // =======================================================
      // RETURN DETAIL
      // =======================================================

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

    for (const detail of filteredShadowTransactionDetails) {
      const shadowTransaction = detail.shadowTransaction;

      const retur = returnByTransaction.get(shadowTransaction.transactionId);

      // =======================================================
      // QUANTITY RETURN
      // =======================================================

      const returnDetail = retur?.details.get(detail.transactionDetailId);

      const quantityReturn = returnDetail?.quantityReturn ?? 0;

      // =======================================================
      // QUANTITY NET
      // =======================================================

      const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

      // =======================================================
      // SHADOW SUBTOTAL
      // =======================================================

      const shadowSubtotal = Number(detail.shadowSubtotal);

      // =======================================================
      // PAYMENT FACTOR
      // =======================================================

      const originalTotalBayar = Number(shadowTransaction.originalTotalBayar);

      const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar);

      const paymentFactor =
        originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

      // =======================================================
      // ALOKASI REFUND
      // =======================================================

      let refundAllocated = 0;

      if (retur && returnDetail && retur.totalRefundDetailAll > 0) {
        const originalRefundAllocated =
          (returnDetail.totalRefundDetail / retur.totalRefundDetailAll) *
          retur.totalRefund;

        refundAllocated = originalRefundAllocated * paymentFactor;
      }

      // =======================================================
      // OMZET NET SHADOW
      // =======================================================

      const omzetNet = Math.max(shadowSubtotal - refundAllocated, 0);

      // =======================================================
      // SIMPAN / TAMBAHKAN PRODUK
      // =======================================================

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
    // MAP PRODUK -> RESPONSE
    // =========================================================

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

          // Ranking kategori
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

  // =========================================================
  // SHADOW - LAPORAN PENJUALAN PRODUK
  // =========================================================

  static async laporanPenjualanProduk(query: {
    shadowFeatureId: number;
    startDate?: string | Date;
    endDate?: string | Date;
    sortQty?: "asc" | "desc";
    sortOmzet?: "asc" | "desc";
    sortLaba?: "asc" | "desc";
  }): Promise<ResponseLaporanProdukByKategoriType | null> {
    const {
      shadowFeatureId,
      startDate,
      endDate,
      sortQty,
      sortOmzet,
      sortLaba,
    } = query;

    // =========================================================
    // SHADOW TRANSACTION
    // =========================================================

    const shadowTransactions = await prisma.shadowTransaction.findMany({
      where: {
        shadowFeatureId,

        transaction: {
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
      },

      select: {
        id: true,
        transactionId: true,

        originalTotalBayar: true,
        shadowTotalBayar: true,

        details: {
          select: {
            transactionDetailId: true,
            produkId: true,
            quantity: true,

            // ============================================
            // SHADOW SUBTOTAL
            // ============================================

            shadowSubtotal: true,

            // ============================================
            // HPP ORIGINAL
            // ============================================

            hpp: true,
          },
        },
      },
    });

    if (shadowTransactions.length === 0) {
      return null;
    }

    // =========================================================
    // PRODUK
    // =========================================================

    const produkIds = [
      ...new Set(
        shadowTransactions.flatMap((transaction) =>
          transaction.details.map((detail) => detail.produkId),
        ),
      ),
    ];

    const produks = await prisma.produk.findMany({
      where: {
        id: {
          in: produkIds,
        },
      },

      select: {
        id: true,

        kategori: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    const produkMap = new Map(produks.map((produk) => [produk.id, produk]));

    // =========================================================
    // RETURN
    // =========================================================

    const transactionIds = shadowTransactions.map(
      (transaction) => transaction.transactionId,
    );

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

    // =========================================================
    // RETURN MAP
    // =========================================================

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

        produkIds: Set<number>;

        totalQtyTerjual: number;
        totalOmzet: number;
        totalLaba: number;
      }
    >();

    // =========================================================
    // GLOBAL PRODUK
    // =========================================================

    const produkIdsTerjual = new Set<number>();

    // =========================================================
    // AGGREGATION
    // =========================================================

    for (const shadowTransaction of shadowTransactions) {
      const returnTransaction = returnByTransaction.get(
        shadowTransaction.transactionId,
      );

      // =======================================================
      // PAYMENT FACTOR
      // =======================================================

      const originalTotalBayar = Number(
        shadowTransaction.originalTotalBayar ?? 0,
      );

      const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar ?? 0);

      const paymentFactor =
        originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

      // =======================================================
      // DETAIL
      // =======================================================

      for (const detail of shadowTransaction.details) {
        const produk = produkMap.get(detail.produkId);

        if (!produk) {
          continue;
        }

        const kategori = produk.kategori;

        // Produk tanpa kategori
        // tidak masuk laporan kategori
        if (!kategori) {
          continue;
        }

        // =====================================================
        // RETURN
        // =====================================================

        const returnDetail = returnTransaction?.details.get(
          detail.transactionDetailId,
        );

        const quantityReturn = returnDetail?.quantityReturn ?? 0;

        // =====================================================
        // QUANTITY NET
        // =====================================================

        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        if (quantityNet <= 0) {
          continue;
        }

        // =====================================================
        // SHADOW OMZET
        // =====================================================

        const shadowSubtotal = Number(detail.shadowSubtotal ?? 0);

        // =====================================================
        // SHADOW REFUND
        // =====================================================

        let shadowRefund = 0;

        if (
          returnDetail &&
          returnTransaction &&
          returnTransaction.totalRefundDetailAll > 0
        ) {
          const originalRefundAllocated =
            (returnDetail.totalRefundDetail /
              returnTransaction.totalRefundDetailAll) *
            returnTransaction.totalRefund;

          shadowRefund = originalRefundAllocated * paymentFactor;
        }

        // =====================================================
        // OMZET NET
        // =====================================================

        const omzetNet = Math.max(shadowSubtotal - shadowRefund, 0);

        // =====================================================
        // HPP NET
        // =====================================================

        /**
         * HPP pada ShadowTransactionDetail
         * adalah HPP original.
         *
         * Karena hpp merupakan total HPP
         * untuk quantity detail, maka
         * dihitung secara proporsional.
         */

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        // =====================================================
        // LABA NET
        // =====================================================

        const labaNet = omzetNet - hppNet;

        // =====================================================
        // PRODUK
        // =====================================================

        produkIdsTerjual.add(detail.produkId);

        // =====================================================
        // KATEGORI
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
    // MAPPING RESPONSE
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

    const sortedKategori = kategori.sort((a, b) => {
      // Quantity
      if (sortQty) {
        return sortQty === "desc"
          ? b.totalQtyTerjual - a.totalQtyTerjual
          : a.totalQtyTerjual - b.totalQtyTerjual;
      }

      // Omzet
      if (sortOmzet) {
        return sortOmzet === "desc"
          ? b.totalOmzet - a.totalOmzet
          : a.totalOmzet - b.totalOmzet;
      }

      // Laba
      if (sortLaba) {
        return sortLaba === "desc"
          ? b.totalLaba - a.totalLaba
          : a.totalLaba - b.totalLaba;
      }

      // Default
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

  // =========================================================
  // SHADOW - DAFTAR LAPORAN PENJUALAN PRODUK BY KATEGORI
  // =========================================================

  static async laporanPenjualanProdukByKategori(params: {
    shadowFeatureId: number;
    kategoriId: number;
    startDate?: string | Date;
    endDate?: string | Date;
    sortQty?: "asc" | "desc";
    sortOmzet?: "asc" | "desc";
    sortLaba?: "asc" | "desc";
  }): Promise<ResponseDaftarLaporanProdukByKategoriType | null> {
    const {
      shadowFeatureId,
      kategoriId,
      startDate,
      endDate,
      sortQty,
      sortOmzet,
      sortLaba,
    } = params;

    // =========================================================
    // PRODUK KATEGORI
    // =========================================================

    const produkKategori = await prisma.produk.findMany({
      where: {
        kategoriId,
      },

      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,
        kategoriId: true,
      },
    });

    if (produkKategori.length === 0) {
      return null;
    }

    const produkIds = produkKategori.map((produk) => produk.id);

    const produkMap = new Map(
      produkKategori.map((produk) => [produk.id, produk]),
    );

    // =========================================================
    // SHADOW TRANSACTION
    // =========================================================

    const shadowTransactions = await prisma.shadowTransaction.findMany({
      where: {
        shadowFeatureId,

        transaction: {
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

        details: {
          some: {
            produkId: {
              in: produkIds,
            },
          },
        },
      },

      select: {
        id: true,
        transactionId: true,

        originalTotalBayar: true,
        shadowTotalBayar: true,

        details: {
          where: {
            produkId: {
              in: produkIds,
            },
          },

          select: {
            transactionDetailId: true,
            produkId: true,
            quantity: true,

            // Shadow omzet
            shadowSubtotal: true,

            // HPP ORIGINAL
            hpp: true,
          },
        },
      },
    });

    if (shadowTransactions.length === 0) {
      return null;
    }

    // =========================================================
    // RETURN
    // =========================================================

    const transactionIds = shadowTransactions.map(
      (transaction) => transaction.transactionId,
    );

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

    const laporanProdukMap = new Map<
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

    for (const shadowTransaction of shadowTransactions) {
      const returnDetails = returnByTransaction.get(
        shadowTransaction.transactionId,
      );

      // =======================================================
      // PAYMENT FACTOR
      // =======================================================

      const originalTotalBayar = Number(
        shadowTransaction.originalTotalBayar ?? 0,
      );

      const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar ?? 0);

      const paymentFactor =
        originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

      // =======================================================
      // DETAILS
      // =======================================================

      for (const detail of shadowTransaction.details) {
        const produk = produkMap.get(detail.produkId);

        if (!produk) {
          continue;
        }

        // =====================================================
        // RETURN
        // =====================================================

        const returnDetail = returnDetails?.get(detail.transactionDetailId);

        const quantityReturn = returnDetail?.quantityReturn ?? 0;

        const totalRefund = returnDetail?.totalRefund ?? 0;

        // =====================================================
        // QUANTITY NET
        // =====================================================

        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        if (quantityNet <= 0) {
          continue;
        }

        // =====================================================
        // SHADOW OMZET
        // =====================================================

        const shadowSubtotal = Number(detail.shadowSubtotal ?? 0);

        // =====================================================
        // SHADOW REFUND
        // =====================================================

        const shadowRefund = totalRefund * paymentFactor;

        // =====================================================
        // OMZET NET
        // =====================================================

        const omzetNet = Math.max(shadowSubtotal - shadowRefund, 0);

        // =====================================================
        // HPP NET
        // =====================================================

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        // =====================================================
        // LABA NET
        // =====================================================

        const labaNet = omzetNet - hppNet;

        // =====================================================
        // PRODUK MAP
        // =====================================================

        const existingProduk = laporanProdukMap.get(produk.id);

        if (existingProduk) {
          existingProduk.totalQtyTerjual += quantityNet;

          existingProduk.totalOmzet += omzetNet;

          existingProduk.totalLaba += labaNet;
        } else {
          laporanProdukMap.set(produk.id, {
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

    const produk = [
      ...laporanProdukMap.values(),
    ] as ResponseDaftarLaporanProdukDetailByKategoriType[];

    // =========================================================
    // EMPTY
    // =========================================================

    if (produk.length === 0) {
      return null;
    }

    // =========================================================
    // SORT
    // =========================================================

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

    // =========================================================
    // TOTAL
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
