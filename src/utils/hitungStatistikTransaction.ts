// =====================================================
// SELECT STATISTIK TRANSACTION
// =====================================================

import prisma from "../libs/prisma";
import {
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  STATUS_INVENTORI_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { Prisma } from "../../generated/prisma/client";
import { Decimal } from "@prisma/client/runtime/client";
import { ResponseRiwayatTransactionType } from "../models/transaction.model";

export const statistikTransactionSelect = {
  id: true,
  nomorTransaksi: true,
  totalItem: true,
  totalBayar: true,
  ongkir: true,
  metodePembayaran: true,
  status: true,
  completedAt: true,
  sortDate: true,
  totalDiskon: true,

  tempo: {
    select: {
      installments: {
        select: {
          nominal: true,

          tempoPayments: {
            select: {
              nominal: true,
            },
          },
        },
      },
    },
  },

  details: {
    select: {
      id: true,
      produkId: true,
      quantity: true,
      hpp: true,
    },
  },

  transactionPayments: {
    select: {
      nominal: true,
    },
  },
} satisfies Prisma.TransactionSelect;

// =====================================================
// TYPE
// =====================================================

export type StatistikTransaction = Prisma.TransactionGetPayload<{
  select: typeof statistikTransactionSelect;
}>;

// =====================================================
// RETURN TYPE
// =====================================================

export type ReturnStatistic = {
  totalRefund: number;
  totalItemReturn: number;
  details: Map<number, number>;
};

// =====================================================
// GET TRANSACTION UNTUK STATISTIK
// =====================================================

export const getTransactionStatistics = async (
  where: Prisma.TransactionWhereInput,
): Promise<StatistikTransaction[]> => {
  return prisma.transaction.findMany({
    where: {
      AND: [
        where,
        {
          status: {
            in: [
              TRANSACTION_STATUS_TYPE.COMPLETED,
              TRANSACTION_STATUS_TYPE.BOOKING,
            ],
          },
        },
      ],
    },

    select: statistikTransactionSelect,
  });
};

// =====================================================
// GET APPROVED RETURN
// =====================================================

export const getApprovedReturns = async (transactionIds: number[]) => {
  if (transactionIds.length === 0) {
    return [];
  }

  return prisma.returnTransaction.findMany({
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
  });
};

// =====================================================
// BUILD RETURN STATISTIC
// =====================================================

export const buildReturnStatistic = (
  returns: Awaited<ReturnType<typeof getApprovedReturns>>,
) => {
  const returnByTransaction = new Map<number, ReturnStatistic>();

  let totalRefund = 0;
  let totalItemDiretur = 0;

  for (const retur of returns) {
    const existing = returnByTransaction.get(retur.transactionId);

    const statistic: ReturnStatistic = existing ?? {
      totalRefund: 0,
      totalItemReturn: 0,
      details: new Map<number, number>(),
    };

    // ===================================================
    // TOTAL REFUND
    // ===================================================

    const refund = Number(retur.totalRefundAll);

    statistic.totalRefund += refund;

    totalRefund += refund;

    // ===================================================
    // DETAIL RETURN
    // ===================================================

    for (const detail of retur.details) {
      const quantityReturn = detail.quantityReturn;

      statistic.totalItemReturn += quantityReturn;

      totalItemDiretur += quantityReturn;

      statistic.details.set(
        detail.transactionDetailId,
        (statistic.details.get(detail.transactionDetailId) ?? 0) +
          quantityReturn,
      );
    }

    returnByTransaction.set(retur.transactionId, statistic);
  }

  return {
    returnByTransaction,
    totalRefund,
    totalItemDiretur,
  };
};

// =====================================================
// GET BARANG KELUAR
// =====================================================

export const getBarangKeluarStatistics = async (params: {
  startDate?: Date;
  endDate?: Date;
}) => {
  const { startDate, endDate } = params;

  return prisma.barangKeluar.findMany({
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
};

// =====================================================
// HITUNG TRANSACTION PAYMENT
// =====================================================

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

// =====================================================
// HITUNG TEMPO PAYMENT
// =====================================================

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

// =====================================================
// HITUNG STATISTIK TRANSACTION
// =====================================================

export const hitungStatistikTransaction = (params: {
  transactions: StatistikTransaction[];

  returns: Awaited<ReturnType<typeof getApprovedReturns>>;

  barangKeluar: Awaited<ReturnType<typeof getBarangKeluarStatistics>>;
}): ResponseRiwayatTransactionType["statistik"] => {
  const { transactions, returns, barangKeluar } = params;

  // ===================================================
  // RETURN MAP
  // ===================================================

  const { returnByTransaction, totalRefund } = buildReturnStatistic(returns);

  // ===================================================
  // STATISTIK
  // ===================================================

  let totalTransaksi = 0;

  let totalProdukTerjual = 0;

  let totalItemTerjual = 0;

  let totalOmzet = 0;

  let totalModal = 0;

  let totalKasMasuk = 0;

  let totalOngkir = 0;

  let totalPiutang = 0;

  let totalDiskon = 0;

  const produkIdsSelesaiSet = new Set<number>();

  // ===================================================
  // SINGLE PASS TRANSACTION
  // ===================================================

  for (const transaction of transactions) {
    // total diskon
    totalDiskon += Number(transaction.totalDiskon);

    // =================================================
    // TOTAL BAYAR
    // =================================================

    const totalBayar = Number(transaction.totalBayar);

    // =================================================
    // PAYMENT TRANSACTION
    // =================================================

    const transactionPaymentSum = hitungTransactionPayment(
      transaction.transactionPayments,
    );

    // =================================================
    // PAYMENT TEMPO
    // =================================================

    const tempoPaymentSum = hitungTempoPayment(transaction.tempo);

    // =================================================
    // TOTAL PAYMENT
    // =================================================

    const totalPembayaran = transactionPaymentSum + tempoPaymentSum;

    // =================================================
    // KAS MASUK KOTOR
    // =================================================

    totalKasMasuk += totalPembayaran;

    // =================================================
    // COMPLETED
    // =================================================

    if (transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
      // ===============================================
      // TOTAL TRANSAKSI
      // ===============================================

      totalTransaksi++;

      // ===============================================
      // RETURN
      // ===============================================

      const retur = returnByTransaction.get(transaction.id);

      const totalRefundRetur = retur?.totalRefund ?? 0;

      const totalItemReturn = retur?.totalItemReturn ?? 0;

      // ===============================================
      // ONGKIR
      // ===============================================

      const ongkir = Number(transaction.ongkir ?? 0);

      totalOngkir += ongkir;

      // ===============================================
      // OMZET NET
      // ===============================================

      const omzetNet = Math.max(totalBayar - totalRefundRetur - ongkir, 0);

      totalOmzet += omzetNet;

      // ===============================================
      // ITEM TERJUAL NET
      // ===============================================

      const totalItemNet = Math.max(transaction.totalItem - totalItemReturn, 0);

      totalItemTerjual += totalItemNet;

      // ===============================================
      // DETAIL PRODUK
      // ===============================================

      for (const detail of transaction.details) {
        // =============================================
        // QUANTITY RETURN
        // =============================================

        const quantityReturn = retur?.details.get(detail.id) ?? 0;

        // =============================================
        // QUANTITY NET
        // =============================================

        const quantityNet = Math.max(detail.quantity - quantityReturn, 0);

        // =============================================
        // PRODUK TERJUAL
        // =============================================

        if (quantityNet > 0) {
          produkIdsSelesaiSet.add(detail.produkId);
        }

        // =============================================
        // HPP
        // =============================================

        const hpp = Number(detail.hpp ?? 0);

        const hppNet =
          detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;

        // =============================================
        // MODAL
        // =============================================

        totalModal += hppNet;
      }
    }
  }

  // ===================================================
  // TOTAL PRODUK TERJUAL
  // ===================================================

  totalProdukTerjual = produkIdsSelesaiSet.size;

  // ===================================================
  // KAS MASUK BERSIH
  // ===================================================

  const totalKasMasukBersih = totalKasMasuk - totalRefund;

  // ===================================================
  // KERUGIAN BARANG KELUAR
  // ===================================================

  let totalKerugianBarangKeluar = 0;

  let totalBarangRusak = 0;

  let totalBarangHilang = 0;

  for (const barang of barangKeluar) {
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

  // ===================================================
  // TOTAL KERUGIAN
  // ===================================================

  const totalKerugian = totalKerugianBarangKeluar;

  // ===================================================
  // TOTAL LABA
  // ===================================================

  const totalLabaKotor = totalOmzet - totalModal;

  const totalLaba = totalLabaKotor - totalKerugian;

  // ===================================================
  // TOTAL PIUTANG
  // ===================================================

  for (const transaction of transactions) {
    if (transaction.metodePembayaran !== PAYMENT_METHOD_TYPE.TEMPO) {
      continue;
    }

    if (!transaction.tempo) {
      continue;
    }

    // ===============================================
    // INSTALLMENT
    // ===============================================

    for (const installment of transaction.tempo.installments) {
      const nominalInstallment = Number(installment.nominal);

      // =============================================
      // TOTAL DIBAYAR
      // =============================================

      const totalDibayar = installment.tempoPayments.reduce(
        (sum, payment) => sum + Number(payment.nominal),
        0,
      );

      // =============================================
      // SISA INSTALLMENT
      // =============================================

      const sisa = Math.max(0, nominalInstallment - totalDibayar);

      // =============================================
      // TOTAL PIUTANG
      // =============================================

      totalPiutang += sisa;
    }
  }

  // ===================================================
  // RETURN
  // ===================================================

  return {
    totalTransaksi,
    totalProdukTerjual,
    totalItemTerjual,
    totalOmzet,
    totalModal,
    totalLaba,
    totalKasMasuk: totalKasMasukBersih,
    totalPiutang,
    totalOngkir,
    totalDiskon,
  };
};
