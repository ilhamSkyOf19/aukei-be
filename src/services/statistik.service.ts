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
  ResponseStatistikTopPelangganType,
  ResponseStatistikTopProdukType,
  ResponseStatistikType,
} from "../models/statistik.model";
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
            completedAt: {
              ...(startDate && { gte: startDate }),
              ...(endDate && { lte: endDate }),
            },
          }
        : {}),

      status: TRANSACTION_STATUS_TYPE.COMPLETED,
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

        metodePembayaran: true,

        status: true,

        details: {
          select: {
            produkId: true,

            quantity: true,

            hpp: true,

            laba: true,

            hppStatus: true,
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

    const totalKerugian = resultBarangKeluar.reduce(
      (barangAcc, barang) => barangAcc + Number(barang.totalNilai),
      0,
    );

    // total barang rusak
    const totalBarangRusak = resultBarangKeluar.filter(
      (item) => item.jenisKeluar,
    ).length;

    // total barang hilang
    const totalBarangHilang = resultBarangKeluar.filter(
      (item) => item.jenisKeluar,
    ).length;

    //
    // total omzet
    //
    const totalOmzet = result.reduce(
      (acc, trx) => acc + Number(trx.totalBayar),
      0,
    );

    //
    // total modal (HPP)
    //
    const totalModalPenjualan = result.reduce(
      (transactionAcc, transaction) =>
        transactionAcc +
        transaction.details.reduce(
          (detailAcc, detail) => detailAcc + Number(detail.hpp ?? 0),
          0,
        ),
      0,
    );

    //
    // total laba
    //
    const totalLabaKotor = result.reduce(
      (transactionAcc, transaction) =>
        transactionAcc +
        transaction.details.reduce(
          (detailAcc, detail) => detailAcc + Number(detail.laba ?? 0),
          0,
        ),
      0,
    );

    // total laba bersih
    const totalLabaBersih = totalLabaKotor - totalKerugian;

    //
    // rata-rata transaksi
    //
    const totalRataRataTransaksi =
      totalTransaksi > 0 ? totalOmzet / totalTransaksi : 0;

    //
    // transaksi tempo
    //
    const transaksiTempo = result.filter(
      (item) =>
        item.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO &&
        (item.tempo?.status === TEMPO_STATUS_TYPE.UNPAID ||
          item.tempo?.status === TEMPO_STATUS_TYPE.OVERDUE),
    );

    //
    // total piutang
    //
    const totalPiutang = transaksiTempo.reduce(
      (acc, item) => acc + Number(item.totalBayar),
      0,
    );

    //
    // produk unik terjual
    //
    const produkIds = [
      ...new Set(
        result.flatMap((trx) => trx.details.map((detail) => detail.produkId)),
      ),
    ];

    const totalProdukTerjual = produkIds.length;

    //
    // total item terjual
    //
    const totalItemTerjual = result.reduce(
      (acc, trx) => acc + trx.totalItem,
      0,
    );

    // //
    // // transaksi estimasi
    // //
    // const totalTransaksiEstimasi = result.filter((trx) =>
    //   trx.details.some((detail) => detail.hppStatus === HPP_STATUS.ESTIMATED),
    // ).length;

    // //
    // // transaksi final
    // //
    // const totalTransaksiFinal = result.filter((trx) =>
    //   trx.details.every((detail) => detail.hppStatus === HPP_STATUS.FINAL),
    // ).length;

    return {
      totalTransaksi,

      totalOmzet,

      totalModal: totalModalPenjualan,

      totalKerugian,

      totalLaba: totalLabaBersih,

      totalPiutang,

      totalProdukTerjual,

      totalItemTerjual,

      totalRataRataTransaksi,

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

    // total uang di terima
    const totalUangDiterima = result.reduce(
      (acc, trx) => acc + Number(trx.diBayar),
      0,
    );

    // total kembalian
    const totalUangKembalian = result.reduce(
      (acc, trx) => acc + Number(trx.kembalian),
      0,
    );

    // total kas masuk
    const totalKasMasuk = result.reduce(
      (acc, trx) => acc + Number(trx.diBayar) - Number(trx.kembalian),
      0,
    );

    //
    // total omzet
    //
    const totalOmzet = result.reduce(
      (acc, trx) =>
        acc +
        trx.details.reduce((sum, detail) => sum + Number(detail.subtotal), 0),
      0,
    );

    //
    // total modal (HPP)
    //
    const totalModalPenjualan = result.reduce(
      (transactionAcc, transaction) =>
        transactionAcc +
        transaction.details.reduce(
          (detailAcc, detail) => detailAcc + Number(detail.hpp ?? 0),
          0,
        ),
      0,
    );

    //
    // total laba
    //
    const totalLaba = result.reduce(
      (transactionAcc, transaction) =>
        transactionAcc +
        transaction.details.reduce(
          (detailAcc, detail) => detailAcc + Number(detail.laba ?? 0),
          0,
        ),
      0,
    );

    //
    // rata-rata transaksi
    //
    const totalRataRataTransaksi =
      totalTransaksi > 0 ? totalOmzet / totalTransaksi : 0;

    //
    // transaksi tempo
    //
    const transaksiTempo = result.filter(
      (item) =>
        item.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO &&
        (item.tempo?.status === TEMPO_STATUS_TYPE.UNPAID ||
          item.tempo?.status === TEMPO_STATUS_TYPE.OVERDUE),
    );

    //
    // transaksi booking
    //
    const transaksiBooking = result.filter(
      (item) => item.status === TRANSACTION_STATUS_TYPE.BOOKING,
    );

    //
    // total nilai transaksi booking
    //
    const totalNilaiBooking = transaksiBooking.reduce(
      (acc, item) => acc + Number(item.totalBayar),
      0,
    );

    //
    // total nilai transaksi booking terbayar
    //
    const totalBookingTerbayar = transaksiBooking.reduce(
      (acc, item) => acc + Number(item.diBayar) - Number(item.kembalian),
      0,
    );

    //
    // total nilai transaksi booking belum terbayar
    //
    const totalBookingBelumTerbayar = Math.max(
      0,
      totalNilaiBooking - totalBookingTerbayar,
    );

    //
    // total piutang
    //

    // seperti nya perlu di kurangi dengan uang muka
    const totalPiutang = transaksiTempo.reduce(
      (acc, item) => acc + Number(item.totalBayar),
      0,
    );

    //
    // produk unik terjual
    //
    const produkIds = [
      ...new Set(
        result.flatMap((trx) => trx.details.map((detail) => detail.produkId)),
      ),
    ];

    const totalProdukTerjual = produkIds.length;

    //
    // total item terjual
    //
    const totalItemTerjual = result.reduce(
      (acc, trx) => acc + trx.totalItem,
      0,
    );

    // //
    // // transaksi estimasi
    // //
    // const totalTransaksiEstimasi = result.filter((trx) =>
    //   trx.details.some((detail) => detail.hppStatus === HPP_STATUS.ESTIMATED),
    // ).length;

    // //
    // // transaksi final
    // //
    // const totalTransaksiFinal = result.filter((trx) =>
    //   trx.details.every((detail) => detail.hppStatus === HPP_STATUS.FINAL),
    // ).length;

    console.log(JSON.stringify(result, null, 2));

    return {
      totalTransaksi,

      totalOmzet,

      totalModal: totalModalPenjualan,

      totalLaba,

      totalUangDiterima,

      totalUangKembalian,

      totalKasMasuk,

      totalPiutangTempo: metodePembayaran
        ? metodePembayaran === "TEMPO"
          ? totalPiutang
          : undefined
        : totalPiutang,

      totalPiutangKasMasuk: Math.abs(totalOmzet - totalKasMasuk),

      totalProdukTerjual,

      totalItemTerjual,

      totalRataRataTransaksi,

      totalBookingBelumTerbayar,

      totalBookingTerbayar,

      totalNilaiBooking,

      totalTransaksiBooking: transaksiBooking.length,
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
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseStatistikTopPelangganType[] | null> {
    const result = await prisma.transaction.groupBy({
      by: ["pelangganId"],
      where: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
        completedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        totalBayar: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          totalBayar: "desc",
        },
      },
      take: 5,
    });

    const pelangganIds = result.map((item) => item.pelangganId);

    const pelanggan = await prisma.pelanggan.findMany({
      where: {
        id: {
          in: pelangganIds,
        },
      },
      select: {
        id: true,
        nama: true,
      },
    });

    const pelangganMap = new Map(pelanggan.map((item) => [item.id, item.nama]));

    return result.map((item) => ({
      id: item.pelangganId,
      nama: pelangganMap.get(item.pelangganId) ?? "-",
      totalTransaksi: item._count.id,
      totalBelanja: Number(item._sum.totalBayar ?? 0),
    }));
  }

  // statistik top produk
  static async statistikTopProduk(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseStatistikTopProdukType[] | null> {
    const result = await prisma.transactionDetail.groupBy({
      by: ["produkId"],
      where: {
        transaction: {
          status: TRANSACTION_STATUS_TYPE.COMPLETED,
          completedAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
      _sum: {
        quantity: true,
        subtotal: true,
      },
      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
      take: 5,
    });

    const totalOmzet = result.reduce(
      (total, item) => total + Number(item._sum.subtotal ?? 0),
      0,
    );

    const produkIds = result.map((item) => item.produkId);

    const produk = await prisma.produk.findMany({
      where: {
        id: {
          in: produkIds,
        },
      },
      select: {
        id: true,
        nama: true,
        kode: true,
      },
    });

    const produkMap = new Map(produk.map((item) => [item.id, item]));

    return result.map((item) => {
      const p = produkMap.get(item.produkId);

      const totalProduk = item._sum.subtotal ?? 0;

      return {
        id: item.produkId,
        nama: p?.nama ?? "-",
        kode: p?.kode ?? "-",
        totalTerjual: item._sum.quantity ?? 0,
        totalOmzet: Number(item._sum.subtotal ?? 0),
        value:
          totalOmzet === 0
            ? 0
            : Number(((Number(totalProduk) / totalOmzet) * 100).toFixed(2)),
      };
    });
  }
}
