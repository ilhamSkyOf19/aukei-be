import { endOfDay, endOfYear, startOfDay, startOfYear } from "date-fns";

import {
  CandidateTransaction,
  CreateShadowTransactionType,
  CustomShadowTransactionResponseType,
  ResponseCreateShadowTransactionType,
  SelectedTransaction,
  ShadowTempoInstallmentResponseType,
  ShadowTempoPaymentResponseType,
  ShadowTempoResponseType,
  ShadowTransactionDetailResponseType,
  ShadowTransactionPaymentResponseType,
  ShadowTransactionResponseType,
} from "../models/shadowTransaction.model";
import prisma from "../libs/prisma";
import { AppError } from "../types/response.type";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  STATUS_INVENTORI_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import {
  ResponseFieldTempo,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseTransactionType,
} from "../models/transaction.model";
import { Prisma } from "../../generated/prisma/client";
import { generateImgUrl } from "../utils/utils";
import { formatRupiah, getDateKey } from "../helpers/helpers";
import { ReturnStatistik } from "../models/statistik.model";
import { Decimal } from "@prisma/client/runtime/client";
import { getTransactionStatistics } from "./transaction.service";
import {
  getApprovedReturns,
  getBarangKeluarStatistics,
  hitungStatistikTransaction,
} from "../utils/hitungStatistikTransaction";
import {
  hitungStatistikRiwayatPelanggan,
  toRiwayatPelangganStatisticItem,
} from "../utils/statistikTransactionPelanggan";
import { ResponsePelangganWithRiwayatAndMetaType } from "../models/pelanggan.model";

// ============================================================
// TYPE
// ============================================================

export class ShadowTransactionServices {
  // find transaction
  static async findRiwayatShadowTransaction(
    query: PaginationType & {
      shadowFeatureId: number;
      startDate?: Date;
      endDate?: Date;
      metodePembayaran?: PAYMENT_METHOD_TYPE;
    },
  ): Promise<ResponseRiwayatTransactionType | null> {
    const {
      shadowFeatureId,
      metodePembayaran,
      endDate,
      limit = 8,
      page = 1,
      search,
      sort,
      startDate,
    } = query;

    // =====================================================
    // CURRENT PAGE
    // =====================================================

    const currentPage = page < 1 ? 1 : page;

    // =====================================================
    // CONDITIONAL SHADOW
    // =====================================================

    const andConditions: Prisma.ShadowTransactionWhereInput[] = [
      {
        shadowFeatureId,
      },
    ];

    // =====================================================
    // METODE PEMBAYARAN
    // =====================================================

    if (metodePembayaran) {
      andConditions.push({
        transaction: {
          metodePembayaran,
        },
      });
    }

    // =====================================================
    // SEARCH
    // =====================================================

    if (search) {
      andConditions.push({
        transaction: {
          OR: [
            {
              pelanggan: {
                nama: {
                  contains: search,
                },
              },
            },

            {
              nomorTransaksi: {
                contains: search,
              },
            },
          ],
        },
      });
    }

    // =====================================================
    // FILTER TANGGAL
    // =====================================================

    if (startDate || endDate) {
      const sortDate = {
        ...(startDate && {
          gte: startDate,
        }),

        ...(endDate && {
          lte: endDate,
        }),
      };

      andConditions.push({
        transaction: {
          sortDate,
        },
      });
    }

    // =====================================================
    // WHERE
    // =====================================================

    const conditional: Prisma.ShadowTransactionWhereInput = {
      AND: andConditions,
    };

    // =====================================================
    // TOTAL DATA
    // =====================================================

    const totalData = await prisma.shadowTransaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // =====================================================
    // CURRENT PAGE
    // =====================================================

    const shadowTransactions = await prisma.shadowTransaction.findMany({
      where: conditional,

      select: {
        id: true,
        shadowFeatureId: true,
        transactionId: true,

        transaction: {
          select: {
            id: true,
            nomorTransaksi: true,
            completedAt: true,
            tanggalBooking: true,
            sortDate: true,

            pelanggan: {
              select: {
                id: true,
                nama: true,
                noWa: true,
              },
            },

            kasir: {
              select: {
                id: true,
                nama: true,
                username: true,
              },
            },

            totalItem: true,
            totalBayar: true,
            metodePembayaran: true,
            status: true,
            ongkir: true,

            tempo: {
              select: {
                status: true,
              },
            },
          },
        },
      },

      orderBy: {
        transaction: {
          sortDate: (sort as SORT_ORDER) || "desc",
        },
      },

      take: limit,

      skip: (currentPage - 1) * limit,
    });

    // =====================================================
    // TRANSACTION IDS
    // =====================================================

    const transactionIds = shadowTransactions.map((item) => item.transactionId);

    // =====================================================
    // GET SEMUA SHADOW TRANSACTION
    // UNTUK STATISTIK
    // =====================================================

    const allShadowTransactions = await prisma.shadowTransaction.findMany({
      where: conditional,

      select: {
        transactionId: true,
      },
    });

    const statisticTransactionIds = allShadowTransactions.map(
      (item) => item.transactionId,
    );

    // =====================================================
    // GET ORIGINAL TRANSACTION
    // =====================================================

    const statisticTransactions =
      statisticTransactionIds.length > 0
        ? await getTransactionStatistics({
            id: {
              in: statisticTransactionIds,
            },
          })
        : [];

    // =====================================================
    // GET APPROVED RETURN
    // =====================================================

    const returns = await getApprovedReturns(
      statisticTransactions.map((transaction) => transaction.id),
    );

    // =====================================================
    // GET BARANG KELUAR
    // =====================================================

    const resultBarangKeluar = await getBarangKeluarStatistics({
      startDate,
      endDate,
    });

    // =====================================================
    // HITUNG STATISTIK
    // =====================================================

    const statistik = hitungStatistikTransaction({
      transactions: statisticTransactions,

      returns,

      barangKeluar: resultBarangKeluar,
    });

    // =====================================================
    // RESPONSE
    // =====================================================

    return {
      data: shadowTransactions.map((item) => ({
        id: item.transaction.id,

        nomorTransaksi: item.transaction.nomorTransaksi,

        metodePembayaran: item.transaction
          .metodePembayaran as PAYMENT_METHOD_TYPE,

        pelanggan: item.transaction.pelanggan,

        kasir: item.transaction.kasir,

        totalBayar: Number(item.transaction.totalBayar),

        totalItem: item.transaction.totalItem,

        status: item.transaction.status as TRANSACTION_STATUS_TYPE,

        completedAt: item.transaction.completedAt,
      })),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },

      statistik,
    };
  }

  static async findAllShadowByPelanggan(params: {
    pelangganId: number;
    shadowId: number;
    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
      metodePembayaran?: PAYMENT_METHOD_TYPE;
    };
  }): Promise<ResponseRiwayatTransaksiPelangganType | null> {
    const {
      pelangganId,
      shadowId,
      query: {
        limit = 8,
        page = 1,
        search,
        sort,
        startDate,
        endDate,
        metodePembayaran,
      },
    } = params;

    // =====================================================
    // CURRENT PAGE
    // =====================================================

    const currentPage = Math.max(1, page);

    // =====================================================
    // GET PELANGGAN
    // =====================================================

    const pelanggan = await prisma.pelanggan.findUnique({
      where: {
        id: pelangganId,
      },

      select: {
        id: true,
        nama: true,
        noWa: true,
        isActive: true,
      },
    });

    if (!pelanggan) {
      return null;
    }

    // =====================================================
    // CONDITIONS
    // =====================================================

    const andConditions: Prisma.ShadowTransactionWhereInput[] = [
      // ===================================================
      // SHADOW FEATURE
      // ===================================================

      {
        shadowFeatureId: shadowId,
      },

      // ===================================================
      // PELANGGAN
      // ===================================================

      {
        transaction: {
          pelangganId,
        },
      },

      // ===================================================
      // STATUS
      // ===================================================

      {
        transaction: {
          status: TRANSACTION_STATUS_TYPE.COMPLETED,
        },
      },
    ];

    // =====================================================
    // METODE PEMBAYARAN
    // =====================================================

    if (metodePembayaran) {
      andConditions.push({
        transaction: {
          metodePembayaran,
        },
      });
    }

    // =====================================================
    // SEARCH
    // =====================================================

    if (search) {
      andConditions.push({
        transaction: {
          OR: [
            {
              nomorTransaksi: {
                contains: search,
              },
            },

            {
              pelanggan: {
                nama: {
                  contains: search,
                },
              },
            },
          ],
        },
      });
    }

    // =====================================================
    // FILTER TANGGAL
    // =====================================================

    if (startDate || endDate) {
      andConditions.push({
        transaction: {
          completedAt: {
            ...(startDate && {
              gte: startDate,
            }),

            ...(endDate && {
              lte: endDate,
            }),
          },
        },
      });
    }

    // =====================================================
    // WHERE
    // =====================================================

    const where: Prisma.ShadowTransactionWhereInput = {
      AND: andConditions,
    };

    // =====================================================
    // TOTAL DATA
    // =====================================================

    const totalData = await prisma.shadowTransaction.count({
      where,
    });

    const totalPage = Math.ceil(totalData / limit);

    // =====================================================
    // GET SHADOW TRANSACTIONS
    //
    // Shadow hanya menentukan transactionId.
    // Semua data berasal dari Transaction asli.
    // =====================================================

    const result = await prisma.shadowTransaction.findMany({
      where,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        transaction: {
          completedAt: (sort ?? "desc") as SORT_ORDER,
        },
      },

      select: {
        transaction: {
          select: {
            id: true,

            nomorTransaksi: true,

            completedAt: true,

            totalItem: true,

            totalBayar: true,

            metodePembayaran: true,

            status: true,

            pelanggan: {
              select: {
                id: true,
                nama: true,
                noWa: true,
              },
            },

            tempo: {
              select: {
                status: true,
              },
            },

            details: {
              select: {
                produkId: true,
              },
            },
          },
        },
      },
    });

    // =====================================================
    // STATISTIK
    // =====================================================

    const statistik = hitungStatistikRiwayatPelanggan(
      toRiwayatPelangganStatisticItem(result.map((item) => item.transaction)),
    );

    // =====================================================
    // RESPONSE
    // =====================================================

    return {
      data: {
        pelanggan,

        statistik,

        transaksi: result.map((item) => ({
          id: item.transaction.id,

          nomorTransaksi: item.transaction.nomorTransaksi,

          pelanggan: item.transaction.pelanggan,

          metodePembayaran: item.transaction
            .metodePembayaran as PAYMENT_METHOD_TYPE,

          totalBayar: Number(item.transaction.totalBayar),

          totalItem: item.transaction.totalItem,

          completedAt: item.transaction.completedAt,

          status: item.transaction.status as TRANSACTION_STATUS_TYPE,

          statusTempo: item.transaction.tempo?.status as TEMPO_STATUS_TYPE,
        })),
      },

      meta: {
        totalData,

        totalPage,

        currentPage,

        limit,
      },
    };
  }

  // create v 2
  /**
   * Custom Shadow Transaction
   *
   * Prinsip:
   *
   * 1. User hanya menentukan customOmzet.
   * 2. Sistem memilih transaksi berdasarkan omzet.
   * 3. Setiap hari yang memiliki transaksi eligible
   *    wajib memiliki minimal 1 transaksi terpilih.
   * 4. Modal mengikuti transaksi yang terpilih.
   * 5. Tidak ada manipulasi harga/laba/payment.
   */
  static async cutAll(params: {
    shadowFeatureId: number;
    periode: number;
    customOmzet: number;
  }): Promise<CustomShadowTransactionResponseType> {
    const { shadowFeatureId, periode, customOmzet } = params;

    // ============================================================
    // GET SHADOW FEATURE
    // ============================================================

    const shadowFeature = await prisma.shadowFeature.findUnique({
      where: {
        id: shadowFeatureId,
      },
    });

    if (!shadowFeature) {
      throw new AppError("Shadow feature tidak ditemukan");
    }

    if (!shadowFeature.isActive) {
      throw new AppError("Shadow feature sedang tidak aktif");
    }

    // ============================================================
    // DATE RANGE
    // ============================================================

    const currentYear = new Date().getFullYear();

    const startDateTime = startOfYear(new Date(periode, 0, 1));

    const endDateTime =
      periode === currentYear
        ? endOfDay(new Date())
        : endOfYear(new Date(periode, 0, 1));

    // ============================================================
    // STEP 1
    //
    // AMBIL TRANSAKSI COMPLETED
    //
    // Hanya data yang diperlukan untuk selection.
    // ============================================================

    const transactions = await prisma.transaction.findMany({
      where: {
        status: "COMPLETED",

        completedAt: {
          gte: startDateTime,
          lte: endDateTime,
        },
      },

      select: {
        id: true,
        completedAt: true,

        details: {
          select: {
            subtotal: true,
          },
        },
      },

      orderBy: {
        completedAt: "asc",
      },
    });

    const totalTransaction = transactions.length;

    if (transactions.length === 0) {
      return {
        shadowFeatureId,
        periode,
        targetOmzet: customOmzet,
        actualOmzet: 0,
        selisihOmzet: -customOmzet,
        actualModal: 0,
        actualLaba: 0,
        totalTransaction: 0,
        totalAvailable: 0,
        totalSelected: 0,
        totalSkipped: 0,
        transactions: [],
      };
    }

    // ============================================================
    // STEP 2
    //
    // CUSTOM MODE = REBUILD
    //
    // Candidate selalu berasal dari transaksi asli.
    // Shadow lama tidak digunakan untuk menentukan candidate.
    // ============================================================

    const transactionIds = transactions.map((transaction) => transaction.id);

    // ============================================================
    // STEP 3
    //
    // BUAT CANDIDATE
    //
    // Omzet = total subtotal produk.
    // Ongkir tidak masuk ke target omzet.
    // ============================================================

    const candidates: CandidateTransaction[] = transactions
      .map((transaction) => {
        const omzet = transaction.details.reduce(
          (total, detail) => total + Number(detail.subtotal),
          0,
        );

        return {
          id: transaction.id,
          completedAt: transaction.completedAt,
          omzet,
        };
      })
      .filter((transaction) => transaction.omzet > 0);

    const totalAvailable = candidates.length;

    const totalAvailableOmzet = candidates.reduce(
      (total, transaction) => total + transaction.omzet,
      0,
    );

    // ============================================================
    // JIKA TIDAK ADA TRANSAKSI ELIGIBLE
    // ============================================================

    if (candidates.length === 0) {
      return {
        shadowFeatureId,
        periode,
        targetOmzet: customOmzet,
        actualOmzet: 0,
        selisihOmzet: -customOmzet,
        actualModal: 0,
        actualLaba: 0,
        totalTransaction,
        totalAvailable: 0,
        totalSelected: 0,
        totalSkipped: totalTransaction,
        transactions: [],
      };
    }

    // ============================================================
    // VALIDASI CUSTOM OMZET TERLALU DEKAT
    //
    // Toleransi = 1% dari omzet asli.
    // ============================================================

    const OMZET_TOLERANCE_PERCENT = 0.01;

    const omzetDifference = Math.abs(totalAvailableOmzet - customOmzet);

    const omzetTolerance = totalAvailableOmzet * OMZET_TOLERANCE_PERCENT;

    if (omzetDifference <= omzetTolerance) {
      throw new AppError(
        `Custom omzet terlalu dekat dengan omzet asli. ` +
          `Omzet asli: Rp${formatRupiah(totalAvailableOmzet)}, ` +
          `custom omzet: Rp${formatRupiah(customOmzet)}. ` +
          `Selisih: Rp${formatRupiah(omzetDifference)}. ` +
          `Minimal perbedaan harus lebih dari ` +
          `${OMZET_TOLERANCE_PERCENT * 100}% dari omzet asli.`,
      );
    }

    // ============================================================
    // STEP 4
    //
    // FAST PATH
    // ============================================================

    let selectedTransactions: SelectedTransaction[];

    if (totalAvailableOmzet <= customOmzet) {
      selectedTransactions = [...candidates];
    } else {
      // ==========================================================
      // STEP 5
      //
      // KELOMPOKKAN BERDASARKAN TANGGAL
      // ==========================================================

      const transactionsByDate = new Map<string, CandidateTransaction[]>();

      for (const candidate of candidates) {
        const dateKey = getDateKey(candidate?.completedAt ?? new Date());

        const current = transactionsByDate.get(dateKey) ?? [];

        current.push(candidate);

        transactionsByDate.set(dateKey, current);
      }

      // ==========================================================
      // STEP 6
      //
      // AMBIL 1 TRANSAKSI TERKECIL SETIAP HARI
      // ==========================================================

      const mandatoryTransactions: CandidateTransaction[] = [];

      const mandatoryIds = new Set<number>();

      for (const dailyTransactions of transactionsByDate.values()) {
        dailyTransactions.sort((a, b) => a.omzet - b.omzet);

        const smallest = dailyTransactions[0];

        if (!smallest) {
          continue;
        }

        mandatoryTransactions.push(smallest);
        mandatoryIds.add(smallest.id);
      }

      const mandatoryOmzet = mandatoryTransactions.reduce(
        (total, transaction) => total + transaction.omzet,
        0,
      );

      // ==========================================================
      // STEP 7
      //
      // VALIDASI TARGET
      // ==========================================================

      if (mandatoryOmzet > customOmzet) {
        throw new AppError(
          `Custom omzet terlalu kecil. ` +
            `Minimal omzet berdasarkan aturan 1 transaksi per hari ` +
            `adalah Rp${formatRupiah(mandatoryOmzet)}, ` +
            `sedangkan target hanya Rp${formatRupiah(customOmzet)}.`,
        );
      }

      // ==========================================================
      // STEP 8
      //
      // SISA TARGET
      // ==========================================================

      const remainingTarget = customOmzet - mandatoryOmzet;

      const optionalCandidates = candidates.filter(
        (candidate) => !mandatoryIds.has(candidate.id),
      );

      // ==========================================================
      // STEP 9
      //
      // GREEDY SELECTION
      // ==========================================================

      const selectedOptional = this.selectOptionalTransactions(
        optionalCandidates,
        remainingTarget,
      );

      // ==========================================================
      // STEP 10
      //
      // GABUNGKAN TRANSAKSI WAJIB + OPTIONAL
      // ==========================================================

      selectedTransactions = [...mandatoryTransactions, ...selectedOptional];

      // ==========================================================
      // STEP 11
      //
      // LOCAL IMPROVEMENT
      // ==========================================================

      selectedTransactions = this.optimizeSelection(
        selectedTransactions,
        candidates,
        customOmzet,
        mandatoryIds,
      );
    }

    // ============================================================
    // STEP 12
    //
    // HITUNG HASIL SELECTION
    // ============================================================

    const selectedIds = new Set(
      selectedTransactions.map((transaction) => transaction.id),
    );

    const actualOmzet = selectedTransactions.reduce(
      (total, transaction) => total + transaction.omzet,
      0,
    );

    const selisihOmzet = actualOmzet - customOmzet;

    // ============================================================
    // STEP 13
    //
    // AMBIL DETAIL HANYA UNTUK TRANSAKSI TERPILIH
    //
    // Digunakan HANYA untuk menghitung modal dan laba.
    //
    // Tidak ada data yang disalin ke Shadow.
    // ============================================================

    const selectedTransactionsForCalculation =
      await prisma.transaction.findMany({
        where: {
          id: {
            in: Array.from(selectedIds),
          },

          status: "COMPLETED",
        },

        select: {
          id: true,

          details: {
            select: {
              hpp: true,
              laba: true,
            },
          },
        },
      });

    if (
      selectedTransactionsForCalculation.length !== selectedTransactions.length
    ) {
      throw new AppError("Sebagian transaksi hasil selection tidak ditemukan.");
    }

    // ============================================================
    // STEP 14
    //
    // HITUNG MODAL & LABA
    // ============================================================

    let actualModal = 0;
    let actualLaba = 0;

    for (const transaction of selectedTransactionsForCalculation) {
      for (const detail of transaction.details) {
        if (detail.hpp === null) {
          throw new AppError(
            `HPP tidak ditemukan untuk transaction detail pada transaksi ID ${transaction.id}`,
          );
        }

        if (detail.laba === null) {
          throw new AppError(
            `Laba tidak ditemukan untuk transaction detail pada transaksi ID ${transaction.id}`,
          );
        }

        actualModal += Number(detail.hpp);
        actualLaba += Number(detail.laba);
      }
    }

    // ============================================================
    // STEP 15
    //
    // REBUILD SHADOW
    //
    // Shadow lama untuk transaksi pada periode tersebut dihapus.
    //
    // Karena sekarang Shadow hanya menyimpan:
    //
    // shadowFeatureId
    // transactionId
    //
    // maka tidak perlu lagi menghapus:
    //
    // - ShadowTransactionDetail
    // - ShadowTransactionPayment
    // - ShadowTempo
    // - ShadowTempoInstallment
    // - ShadowTempoPayment
    // ============================================================

    const result = await prisma.$transaction(
      async (tx) => {
        // ========================================================
        // HAPUS SHADOW LAMA
        // ========================================================

        await tx.shadowTransaction.deleteMany({
          where: {
            shadowFeatureId,

            transactionId: {
              in: transactionIds,
            },
          },
        });

        // ========================================================
        // CREATE SHADOW BARU
        //
        // Hanya menyimpan ID transaksi yang terpilih.
        // ========================================================

        if (selectedIds.size > 0) {
          await tx.shadowTransaction.createMany({
            data: Array.from(selectedIds).map((transactionId) => ({
              shadowFeatureId,
              transactionId,
            })),

            skipDuplicates: true,
          });
        }

        // ========================================================
        // AMBIL SHADOW YANG BARU DIBUAT
        //
        // Response hanya membawa identitas Shadow + transaksi.
        // Data detail tetap berasal dari transaction asli.
        // ========================================================

        const shadowTransactions = await tx.shadowTransaction.findMany({
          where: {
            shadowFeatureId,

            transactionId: {
              in: Array.from(selectedIds),
            },
          },

          select: {
            id: true,
            shadowFeatureId: true,
            transactionId: true,
            createdAt: true,
          },

          orderBy: {
            transactionId: "asc",
          },
        });

        return shadowTransactions;
      },
      {
        timeout: 120_000,
      },
    );

    // ============================================================
    // FINAL RESULT
    // ============================================================

    const totalSelected = result.length;

    const totalSkipped = totalTransaction - totalSelected;

    return {
      shadowFeatureId,

      periode,

      targetOmzet: customOmzet,

      actualOmzet,

      selisihOmzet,

      actualModal,

      actualLaba,

      totalTransaction,

      totalAvailable,

      totalSelected,

      totalSkipped,

      transactions: result,
    };
  }

  // ============================================================
  // GREEDY SELECTION
  // ============================================================

  private static selectOptionalTransactions(
    candidates: CandidateTransaction[],
    target: number,
  ): CandidateTransaction[] {
    if (target <= 0 || candidates.length === 0) {
      return [];
    }

    /**
     * Sort descending.
     *
     * Ambil transaksi besar terlebih dahulu selama masih
     * tidak membuat total melewati target.
     */
    const sorted = [...candidates].sort((a, b) => b.omzet - a.omzet);

    const selected: CandidateTransaction[] = [];

    let currentTotal = 0;

    for (const candidate of sorted) {
      if (currentTotal + candidate.omzet <= target) {
        selected.push(candidate);

        currentTotal += candidate.omzet;
      }

      if (currentTotal === target) {
        break;
      }
    }

    return selected;
  }

  // ============================================================
  // LOCAL OPTIMIZATION
  // ============================================================

  private static optimizeSelection(
    selected: CandidateTransaction[],
    allCandidates: CandidateTransaction[],
    target: number,
    mandatoryIds: Set<number>,
  ): CandidateTransaction[] {
    let current = [...selected];

    let currentTotal = current.reduce(
      (total, transaction) => total + transaction.omzet,
      0,
    );

    let currentError = Math.abs(target - currentTotal);

    const selectedIds = new Set(current.map((transaction) => transaction.id));

    const optionalCandidates = allCandidates.filter(
      (candidate) => !selectedIds.has(candidate.id),
    );

    /**
     * Batasi candidate untuk local search.
     *
     * Tidak perlu membandingkan seluruh 8.000 transaksi
     * dengan seluruh transaksi terpilih.
     *
     * Ambil candidate yang paling dekat dengan residual.
     */
    const MAX_NEIGHBOR = 500;

    let improved = true;

    let iteration = 0;

    const MAX_ITERATION = 10;

    while (improved && iteration < MAX_ITERATION) {
      improved = false;

      iteration++;

      const residual = target - currentTotal;

      // ========================================================
      // CASE 1
      //
      // Masih di bawah target.
      //
      // Cari transaksi yang paling cocok dengan residual.
      // ========================================================

      if (residual > 0) {
        const available = optionalCandidates
          .filter((candidate) => !selectedIds.has(candidate.id))
          .filter((candidate) => candidate.omzet <= residual)
          .sort(
            (a, b) =>
              Math.abs(residual - a.omzet) - Math.abs(residual - b.omzet),
          )
          .slice(0, MAX_NEIGHBOR);

        const best = available[0];

        if (best) {
          const newTotal = currentTotal + best.omzet;

          const newError = Math.abs(target - newTotal);

          if (newError < currentError) {
            current.push(best);

            selectedIds.add(best.id);

            currentTotal = newTotal;

            currentError = newError;

            improved = true;

            continue;
          }
        }
      }

      // ========================================================
      // CASE 2
      //
      // 1-SWAP
      //
      // Ganti transaksi optional yang dipilih dengan transaksi
      // optional yang belum dipilih.
      //
      // Mandatory transaction TIDAK BOLEH diganti.
      // ========================================================

      const removable = current.filter(
        (transaction) => !mandatoryIds.has(transaction.id),
      );

      if (removable.length === 0) {
        continue;
      }

      const candidatePool = optionalCandidates
        .filter((candidate) => !selectedIds.has(candidate.id))
        .sort(
          (a, b) =>
            Math.abs(
              target - (currentTotal - (removable[0]?.omzet ?? 0) + a.omzet),
            ) -
            Math.abs(
              target - (currentTotal - (removable[0]?.omzet ?? 0) + b.omzet),
            ),
        )
        .slice(0, MAX_NEIGHBOR);

      let bestSwap:
        | {
            remove: CandidateTransaction;
            add: CandidateTransaction;
            total: number;
            error: number;
          }
        | undefined;

      for (const remove of removable) {
        for (const add of candidatePool) {
          const newTotal = currentTotal - remove.omzet + add.omzet;

          /**
           * Jangan melewati target.
           */
          if (newTotal > target) {
            continue;
          }

          const newError = Math.abs(target - newTotal);

          if (
            newError < currentError &&
            (!bestSwap || newError < bestSwap.error)
          ) {
            bestSwap = {
              remove,
              add,
              total: newTotal,
              error: newError,
            };
          }
        }
      }

      if (bestSwap) {
        current = current.filter(
          (transaction) => transaction.id !== bestSwap!.remove.id,
        );

        current.push(bestSwap.add);

        selectedIds.delete(bestSwap.remove.id);

        selectedIds.add(bestSwap.add.id);

        currentTotal = bestSwap.total;

        currentError = bestSwap.error;

        improved = true;
      }
    }

    return current;
  }

  static async findAllWithRiwayat(
    query: PaginationType & {
      shadowFeatureId: number;
    },
  ): Promise<ResponsePelangganWithRiwayatAndMetaType | null> {
    const { page = 1, limit = 8, search, sort, shadowFeatureId } = query;

    const currentPage = Math.max(page, 1);

    // ============================================================
    // CONDITIONAL PELANGGAN
    // ============================================================

    const conditional: Prisma.PelangganWhereInput = {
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

    // ============================================================
    // TOTAL DATA
    // ============================================================

    const totalData = await prisma.pelanggan.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ============================================================
    // GET PELANGGAN
    //
    // Transaksi hanya mengambil transaksi yang masuk
    // ke ShadowFeature yang diberikan.
    // ============================================================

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
        createdAt: true,
        updatedAt: true,
        isActive: true,

        transactions: {
          where: {
            shadowTransactions: {
              some: {
                shadowFeatureId,
              },
            },
          },

          select: {
            status: true,

            tempo: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    // ============================================================
    // RETURN
    // ============================================================

    return {
      data: result.map((pelanggan) => {
        const statistik = pelanggan.transactions.reduce(
          (acc, transaction) => {
            if (transaction.status === TRANSACTION_STATUS_TYPE.BOOKING) {
              acc.booking++;
            }

            if (!transaction.tempo) {
              return acc;
            }

            switch (transaction.tempo.status) {
              case TEMPO_STATUS_TYPE.PARTIAL:
              case TEMPO_STATUS_TYPE.UNPAID:
                acc.kredit.berjalan++;
                break;

              case TEMPO_STATUS_TYPE.PAID:
                acc.kredit.selesai++;
                break;

              case TEMPO_STATUS_TYPE.OVERDUE:
                acc.kredit.terlambat++;
                break;
            }

            return acc;
          },
          {
            booking: 0,
            kredit: {
              berjalan: 0,
              selesai: 0,
              terlambat: 0,
            },
          },
        );

        const hasKredit =
          statistik.kredit.berjalan > 0 ||
          statistik.kredit.selesai > 0 ||
          statistik.kredit.terlambat > 0;

        const totalTransaction = pelanggan.transactions.length;

        return {
          id: pelanggan.id,
          nama: pelanggan.nama,
          noWa: pelanggan.noWa,
          createdAt: pelanggan.createdAt,
          updatedAt: pelanggan.updatedAt,
          isActive: pelanggan.isActive,
          totalTransaction,
          label: totalTransaction > 5 ? "lama" : "baru",
          booking: statistik.booking,
          kredit: hasKredit ? statistik.kredit : undefined,
        };
      }),

      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }
}
