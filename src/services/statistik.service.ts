import prisma from "../libs/prisma";
import {
  HPP_STATUS,
  PAYMENT_METHOD_TYPE,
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
  ResponseRingkasanStatistikType,
  ResponseStatistikKebutuhanBarangBookingType,
  ResponseStatistikPantauanStokType,
  ResponseStatistikTopPelangganType,
  ResponseStatistikTopPelangganWithMetaType,
  ResponseStatistikTopProdukWithMetaType,
  ResponseStatistikType,
} from "../models/statistik.model";
import { Decimal } from "../../generated/prisma/internal/prismaNamespace";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { generateImgUrl } from "../utils/utils";
export class StatistikServices {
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
        totalItem: true,
        totalBayar: true,
        metodePembayaran: true,
        status: true,

        details: {
          select: {
            produkId: true,
            hpp: true,
            laba: true,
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

    // total kerugian barang
    const resultBarangKeluar = await prisma.barangKeluar.findMany({
      where: {
        ...(startDate || endDate
          ? {
              createdAt: {
                ...(startDate && { gte: startDate }),
                ...(endDate && { lte: endDate }),
              },
            }
          : {}),

        status: STATUS_INVENTORI_TYPE.POSTED,
      },

      select: {
        totalNilai: true,
        jenisKeluar: {
          select: {
            nama: true,
          },
        },
      },
    });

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

    //
    // ==== KEUANGAN (REALISASI) + PENJUALAN + BOOKING + PIUTANG (single pass) ====
    //

    let totalKasMasuk = 0;

    let totalTransaksiSelesai = 0;
    let totalOmzetSelesai = 0;
    let totalModalSelesai = 0;
    let totalLabaKotorSelesai = 0;
    let totalItemTerjual = 0;
    const produkIdsSelesaiSet = new Set<number>();
    let totalBookingAktif = 0;
    let totalPotensiOmzetBooking = 0;
    let totalDpBooking = 0;
    let totalSisaTagihanBooking = 0;
    let totalItemBooking = 0;
    const produkIdsBookingSet = new Set<number>();

    let totalPiutang = 0;

    for (const trx of result) {
      const totalBayar = Number(trx.totalBayar);

      const transactionPaymentSum = hitungTransactionPayment(
        trx.transactionPayments,
      );
      const tempoPaymentSum = hitungTempoPayment(trx.tempo);
      const totalPembayaran = transactionPaymentSum + tempoPaymentSum;

      totalKasMasuk += totalPembayaran;

      if (trx.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        totalTransaksiSelesai += 1;
        totalOmzetSelesai += totalBayar;
        totalItemTerjual += trx.totalItem;

        for (const detail of trx.details) {
          totalModalSelesai += Number(detail.hpp ?? 0);
          totalLabaKotorSelesai += Number(detail.laba ?? 0);
          produkIdsSelesaiSet.add(detail.produkId);
        }
      } else if (trx.status === TRANSACTION_STATUS_TYPE.BOOKING) {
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

      if (trx.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        totalPiutang += Math.max(totalBayar - totalPembayaran, 0);
      }
    }

    const totalProdukTerjual = produkIdsSelesaiSet.size;
    const totalProdukBooking = produkIdsBookingSet.size;

    const rataRataTransaksiSelesai =
      totalTransaksiSelesai > 0 ? totalOmzetSelesai / totalTransaksiSelesai : 0;

    //
    // ==== BARANG KELUAR (single pass) ====
    //

    let totalKerugian = 0;
    let totalBarangRusak = 0;
    let totalBarangHilang = 0;

    for (const barang of resultBarangKeluar) {
      totalKerugian += Number(barang.totalNilai);

      const namaJenis = barang.jenisKeluar.nama.toLowerCase();
      if (namaJenis === "rusak") {
        totalBarangRusak += 1;
      } else if (namaJenis === "hilang") {
        totalBarangHilang += 1;
      }
    }

    // total laba bersih transaksi selesai (dikurangi kerugian barang)
    const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;

    return {
      totalKasMasuk,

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

    const andConditions: Prisma.TransactionWhereInput[] = [];

    // Status
    if (statusTempo) {
      andConditions.push({
        tempo: {
          status: statusTempo,
        },
      });
    }

    // Metode pembayaran
    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    // Status tempo
    if (statusTransaction) {
      andConditions.push({
        status: statusTransaction,
      });
    }

    // Filter tanggal
    if (startDate || endDate) {
      const bookingDate = {
        ...(startDate && { gte: startDate }),
        ...(endDate && { lte: endDate }),
      };

      if (statusTransaction === TRANSACTION_STATUS_TYPE.BOOKING) {
        andConditions.push({
          createdAt: bookingDate,
        });
      } else if (statusTransaction) {
        // COMPLETED / CANCELLED / dll
        andConditions.push({
          completedAt: bookingDate,
        });
      } else {
        // Semua status
        andConditions.push({
          OR: [
            {
              status: TRANSACTION_STATUS_TYPE.BOOKING,
              createdAt: bookingDate,
            },
            {
              status: {
                not: TRANSACTION_STATUS_TYPE.BOOKING,
              },
              completedAt: bookingDate,
            },
          ],
        });
      }
    }

    const conditional: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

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
            produkId: true,

            quantity: true,

            hpp: true,

            laba: true,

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

    //
    // total transaksi
    //
    const totalTransaksi = result.length;

    //
    // Statistik
    //
    let totalUangDiterima = 0;
    let totalUangKembalian = 0;
    let totalKasMasuk = 0;

    let totalOmzet = 0;
    let totalModal = 0;
    let totalLaba = 0;

    let totalPiutangTempo = 0;

    let totalNilaiBooking = 0;
    let totalBookingTerbayar = 0;
    let totalTransaksiBooking = 0;

    let totalItemTerjual = 0;

    const produkIds = new Set<number>();

    //
    // Kalkulasi (Single Pass)
    //
    for (const transaction of result) {
      const totalBayar = Number(transaction.totalBayar);
      const diBayar = Number(transaction.diBayar);
      const kembalian = Number(transaction.kembalian);
      const kasMasuk = diBayar - kembalian;

      //
      // Keuangan
      //
      totalUangDiterima += diBayar;
      totalUangKembalian += kembalian;
      totalKasMasuk += kasMasuk;

      //
      // Item
      //
      totalItemTerjual += transaction.totalItem;

      //
      // Detail transaksi
      //
      for (const detail of transaction.details) {
        totalOmzet += Number(detail.subtotal);
        totalModal += Number(detail.hpp ?? 0);
        totalLaba += Number(detail.laba ?? 0);

        produkIds.add(detail.produkId);
      }

      //
      // Booking
      //
      if (transaction.status === TRANSACTION_STATUS_TYPE.BOOKING) {
        totalTransaksiBooking++;

        totalNilaiBooking += totalBayar;
        totalBookingTerbayar += kasMasuk;
      }

      //
      // Tempo
      //
      if (
        transaction.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO &&
        (transaction.tempo?.status === TEMPO_STATUS_TYPE.UNPAID ||
          transaction.tempo?.status === TEMPO_STATUS_TYPE.OVERDUE)
      ) {
        // sementara dikurangi uang muka
        totalPiutangTempo += Math.max(0, totalBayar - kasMasuk);

        // jika nanti memakai TempoPayment
        // totalPiutangTempo += totalBayar - totalTempoPayment
      }
    }

    //
    // Statistik turunan
    //
    const totalProdukTerjual = produkIds.size;

    const totalBookingBelumTerbayar = Math.max(
      0,
      totalNilaiBooking - totalBookingTerbayar,
    );

    const totalRataRataTransaksi =
      totalTransaksi > 0 ? totalOmzet / totalTransaksi : 0;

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

      totalPiutangKasMasuk: Math.max(0, totalOmzet - totalKasMasuk),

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
        const total = await prisma.transaction.aggregate({
          where: {
            status: TRANSACTION_STATUS_TYPE.COMPLETED,
            completedAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },
          _sum: {
            totalBayar: true,
          },
        });

        return {
          date: period.date,
          value: Number(total._sum.totalBayar ?? 0),
        };
      }),
    );

    return result;
  }

  // chart kas masuk
  static async chartKasMasuk(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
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
            transactionPayments: {
              select: {
                nominal: true,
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
          },
        });

        const totalKasMasuk = transactions.reduce((acc, trx) => {
          const totalTransactionPayment = trx.transactionPayments.reduce(
            (paymentAcc, payment) => paymentAcc + Number(payment.nominal),
            0,
          );

          const totalTempoPayment =
            trx.tempo?.installments.reduce(
              (installmentAcc, installment) =>
                installmentAcc +
                installment.tempoPayments.reduce(
                  (paymentAcc, payment) => paymentAcc + Number(payment.nominal),
                  0,
                ),
              0,
            ) ?? 0;

          return acc + totalTransactionPayment + totalTempoPayment;
        }, 0);

        return {
          date: period.date,
          value: totalKasMasuk,
        };
      }),
    );

    return result;
  }

  static async chartKerugian(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const total = await prisma.barangKeluar.aggregate({
          where: {
            status: STATUS_INVENTORI_TYPE.POSTED,
            createdAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },
          _sum: {
            totalNilai: true,
          },
        });

        return {
          date: period.date,
          value: Number(total._sum.totalNilai ?? 0),
        };
      }),
    );

    return result;
  }

  // chart modal
  static async chartModal(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const result = await prisma.transactionDetail.aggregate({
          _sum: {
            hpp: true,
          },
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

        return {
          date: period.date,
          value: Number(result._sum.hpp ?? 0),
        };
      }),
    );

    return result;
  }

  // chart laba
  static async chartLaba(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPeriods(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const result = await prisma.transactionDetail.aggregate({
          _sum: {
            laba: true,
          },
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

        return {
          date: period.date,
          value:
            Number(result._sum.laba ?? 0) -
            Number(resultBarangKeluar._sum.totalNilai ?? 0),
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
        const total = await prisma.barangKeluar.count({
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
        });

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
        const total = await prisma.barangKeluar.count({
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
        });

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
        const result = await prisma.transaction.aggregate({
          _sum: {
            totalItem: true,
          },
          where: {
            status: TRANSACTION_STATUS_TYPE.COMPLETED,
            completedAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },
        });

        return {
          date: period.date,
          value: result._sum.totalItem ?? 0,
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

      pelanggan: {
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
      },
    };

    const conditionalStar: Prisma.TransactionWhereInput = {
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
    };

    //
    // Ranking Global
    //
    const starGroup = await prisma.transaction.groupBy({
      by: ["pelangganId"],

      where: {
        ...conditionalStar,
      },

      _count: {
        id: true,
      },

      _sum: {
        totalBayar: true,
      },
    });

    const pelangganStar = await prisma.pelanggan.findMany({
      where: {
        id: {
          in: starGroup.map((item) => item.pelangganId!).filter(Boolean),
        },
      },

      select: {
        id: true,
        nama: true,
        noWa: true,
        isActive: true,
      },
    });

    const pelangganStarMap = new Map(
      pelangganStar.map((item) => [item.id, item]),
    );

    //
    // Total Data
    //
    const totalGroup = await prisma.transaction.groupBy({
      by: ["pelangganId"],

      where: {
        ...conditional,
      },
    });

    const totalData = totalGroup.length;

    if (totalData === 0) {
      return null;
    }

    const totalPage = Math.ceil(totalData / limit);

    //
    // Data Halaman
    //
    const result = await prisma.transaction.groupBy({
      by: ["pelangganId"],

      where: {
        ...conditional,
      },

      _count: {
        id: true,
      },

      _sum: {
        totalBayar: true,
      },

      orderBy: sortTotalTransaksi
        ? {
            _count: {
              id: sortTotalTransaksi,
            },
          }
        : sortTotalNilaiTransaksi
          ? {
              _sum: {
                totalBayar: sortTotalNilaiTransaksi,
              },
            }
          : {
              _count: {
                id: "desc",
              },
            },

      skip: (currentPage - 1) * limit,

      take: limit,
    });

    //
    // Data Pelanggan Halaman
    //
    const pelangganPage = await prisma.pelanggan.findMany({
      where: {
        id: {
          in: result.map((item) => item.pelangganId!).filter(Boolean),
        },
      },

      select: {
        id: true,
        nama: true,
        noWa: true,
        isActive: true,
      },
    });

    const pelangganPageMap = new Map(
      pelangganPage.map((item) => [item.id, item]),
    );

    //
    // Ranking Global
    //
    const pelangganMap = new Map<
      number,
      {
        pelangganId: number;
        totalTransaksi: number;
        totalNilaiTransaksi: number;
      }
    >();

    for (const item of starGroup) {
      if (!item.pelangganId) continue;

      const pelanggan = pelangganStarMap.get(item.pelangganId);

      if (!pelanggan) continue;

      pelangganMap.set(item.pelangganId, {
        pelangganId: item.pelangganId,
        totalTransaksi: item._count.id,
        totalNilaiTransaksi: Number(item._sum.totalBayar ?? 0),
      });
    }

    const rankTransaksiMap = new Map<number, number>();

    [...pelangganMap.values()]
      .sort((a, b) => b.totalTransaksi - a.totalTransaksi)
      .slice(0, 5)
      .forEach((item, index) => {
        rankTransaksiMap.set(item.pelangganId, index + 1);
      });

    const rankNilaiTransaksiMap = new Map<number, number>();

    [...pelangganMap.values()]
      .sort((a, b) => b.totalNilaiTransaksi - a.totalNilaiTransaksi)
      .slice(0, 5)
      .forEach((item, index) => {
        rankNilaiTransaksiMap.set(item.pelangganId, index + 1);
      });

    return {
      data: result.map((item) => {
        const pelanggan = pelangganPageMap.get(item.pelangganId!);

        return {
          id: item.pelangganId!,
          nama: pelanggan?.nama ?? "-",
          noWa: pelanggan?.noWa ?? "-",
          isActive: pelanggan?.isActive ?? false,

          totalTransaksi: item._count.id,
          totalNilaiTransaksi: Number(item._sum.totalBayar ?? 0),

          rankTransaksi: rankTransaksiMap.get(item.pelangganId!) ?? null,

          rankNilaiTransaksi:
            rankNilaiTransaksiMap.get(item.pelangganId!) ?? null,
        };
      }),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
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
  ): Promise<ResponseStatistikTopProdukWithMetaType | null> {
    const {
      page = 1,
      limit = 10,
      search,
      sortQty,
      sortOmzet,
      startDate,
      endDate,
      kategori,
    } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.TransactionDetailWhereInput = {
      produk: {
        ...(kategori && {
          kategoriId: kategori,
        }),

        ...(search && {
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
        }),
      },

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
    };

    const conditionalStar: Prisma.TransactionDetailWhereInput = {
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
    };

    //
    // Data lengkap (tanpa filter kategori/search) untuk hitung ranking global
    //
    const starGroup = await prisma.transactionDetail.groupBy({
      by: ["produkId"],

      where: conditionalStar,

      _sum: {
        quantity: true,
        subtotal: true,
      },

      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
    });

    const starProduk = await prisma.produk.findMany({
      where: {
        id: {
          in: starGroup.map((item) => item.produkId),
        },
      },

      select: {
        id: true,
        nama: true,
        kode: true,

        kategori: {
          select: {
            id: true,
          },
        },
      },
    });

    const starProdukMap = new Map(starProduk.map((item) => [item.id, item]));

    //
    // Total Data (dengan filter kategori/search)
    //
    const totalGroup = await prisma.transactionDetail.groupBy({
      by: ["produkId"],
      where: conditional,
    });

    const totalData = totalGroup.length;

    if (totalData === 0) {
      return null;
    }

    const totalPage = Math.ceil(totalData / limit);

    //
    // Data halaman saat ini
    //
    const result = await prisma.transactionDetail.groupBy({
      by: ["produkId"],

      where: conditional,

      _sum: {
        quantity: true,
        subtotal: true,
      },

      orderBy: sortOmzet
        ? {
            _sum: {
              subtotal: sortOmzet,
            },
          }
        : sortQty
          ? {
              _sum: {
                quantity: sortQty,
              },
            }
          : {
              _sum: {
                quantity: "desc",
              },
            },

      skip: (currentPage - 1) * limit,

      take: limit,
    });

    //
    // Produk untuk halaman saat ini
    //
    const produkPage = await prisma.produk.findMany({
      where: {
        id: {
          in: result.map((item) => item.produkId),
        },
      },

      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,
        kategori: {
          select: {
            nama: true,
          },
        },
      },
    });

    const produkPageMap = new Map(produkPage.map((item) => [item.id, item]));

    //
    // Map produk global (dari starGroup) untuk hitung ranking
    //
    const produkMap = new Map<
      number,
      {
        produkId: number;
        nama: string;
        kode: string;
        totalQty: number;
        totalOmzet: number;
      }
    >();

    for (const item of starGroup) {
      const p = starProdukMap.get(item.produkId);

      if (!p) continue;

      produkMap.set(item.produkId, {
        produkId: item.produkId,
        nama: p.nama,
        kode: p.kode,
        totalQty: item._sum.quantity ?? 0,
        totalOmzet: Number(item._sum.subtotal ?? 0),
      });
    }

    const rankQtyMap = new Map<number, number>();

    [...produkMap.values()]
      .sort((a, b) => b.totalQty - a.totalQty)
      .slice(0, 5)
      .forEach((item, index) => {
        rankQtyMap.set(item.produkId, index + 1);
      });

    const rankOmzetMap = new Map<number, number>();

    [...produkMap.values()]
      .sort((a, b) => b.totalOmzet - a.totalOmzet)
      .slice(0, 5)
      .forEach((item, index) => {
        rankOmzetMap.set(item.produkId, index + 1);
      });

    //
    // Produk terlaris #1 per kategori
    //
    const topKategori = new Map<number, number>();

    const kategoriSudahAda = new Set<number>();

    for (const item of starGroup) {
      const p = starProdukMap.get(item.produkId);

      if (!p) continue;

      const kategoriId = p.kategori.id;

      if (!kategoriSudahAda.has(kategoriId)) {
        topKategori.set(item.produkId, 1);
        kategoriSudahAda.add(kategoriId);
      }
    }

    const totalOmzet = result.reduce(
      (sum, item) => sum + Number(item._sum.subtotal ?? 0),
      0,
    );

    return {
      data: result.map((item) => {
        const p = produkPageMap.get(item.produkId);

        const omzet = Number(item._sum.subtotal ?? 0);

        return {
          id: item.produkId,
          nama: p?.nama ?? "-",
          kode: p?.kode ?? "-",
          kategori: p?.kategori?.nama ?? "-",
          totalTerjual: item._sum.quantity ?? 0,
          totalOmzet: omzet,
          img: generateImgUrl({
            filename: p?.img ?? "",
            folderPath: "produk",
          }),

          rankQty: rankQtyMap.get(item.produkId) ?? null,
          rankOmzet: rankOmzetMap.get(item.produkId) ?? null,

          rankKategori: topKategori.get(item.produkId) ?? null,

          value:
            totalOmzet === 0
              ? 0
              : Number(((omzet / totalOmzet) * 100).toFixed(2)),
        };
      }),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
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
}
