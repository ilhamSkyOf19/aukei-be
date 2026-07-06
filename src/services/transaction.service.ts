import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  CreateTransactionForServiceType,
  QueryRiwayatTransactionType,
  ResponseChartType,
  ResponseFieldTempo,
  ResponseRingkasanStatistikType,
  ResponseRiwayatTransactionType,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
  toResponseTransaction,
  UpdateTransactionForServiceType,
} from "../models/transaction.model";
import {
  HPP_STATUS,
  KODE_REFERENSI_PREFIX,
  PAYMENT_METHOD_TYPE,
  STATUS_INVENTORI_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { endOfDay, startOfDay, subMonths } from "date-fns";
import { BarangKeluarDetailServices } from "./barangKeluarDetail.service";
import { getChartPoints } from "../helpers/helpers";

export class TransactionServices {
  private static select = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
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
      },
    },
    details: {
      select: {
        id: true,
        produk: {
          select: {
            id: true,
            img: true,
          },
        },
        hpp: true,
        laba: true,
        hppStatus: true,
        hargaBeliEstimasi: true,
        namaProduk: true,
        kodeProduk: true,
        hargaJual: true,
        quantity: true,
        totalHarga: true,
        diskon: true,
        subtotal: true,
      },
    },
    totalItem: true,
    totalBayar: true,
    diBayar: true,
    totalDiskon: true,
    metodePembayaran: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    tempo: {
      select: {
        id: true,
      },
    },
  };

  private static selectFull = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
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
      },
    },
    details: {
      select: {
        hpp: true,
        laba: true,
        hppStatus: true,
        hargaBeliEstimasi: true,
        id: true,
        produk: {
          select: {
            id: true,
            img: true,
          },
        },
        namaProduk: true,
        kodeProduk: true,
        hargaJual: true,
        quantity: true,
        totalHarga: true,
        diskon: true,
        subtotal: true,
      },
    },
    totalItem: true,
    totalBayar: true,
    diBayar: true,
    totalDiskon: true,
    metodePembayaran: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    tempo: {
      select: {
        id: true,
        jumlahCicilan: true,
        totalTagihan: true,
        uangMuka: true,
        tenor: true,
        installments: {
          select: {
            id: true,
            cicilanKe: true,
            jatuhTempo: true,
            nominal: true,
          },
        },
      },
    },
  };

  // create
  static async create(params: {
    req: CreateTransactionForServiceType;
  }): Promise<ResponseTransactionType | null> {
    const {
      req: {
        details,
        fifoUpdates,
        fifoDetails,
        metodePembayaran,
        nomorTransaksi,
        pelangganId,
        totalBayar,
        totalDiskon,
        totalItem,
        diBayar,
        kasirId,
        id,
        status,
      },
    } = params;

    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.$transaction(async (tx) => {
      //
      // update batch fifo
      //
      for (const item of fifoUpdates) {
        await tx.detailBarangMasuk.update({
          where: {
            id: item.batchId,
          },
          data: {
            sisaStok: {
              decrement: item.quantity,
            },
          },
        });
      }

      //
      // update cache stok
      //
      for (const item of details) {
        await tx.produk.update({
          where: {
            id: item.produkId,
          },
          data: {
            stok: {
              decrement: item.quantity,
            },
          },
        });
      }

      let transaction;

      //
      // UPDATE
      //
      if (id) {
        await tx.transactionDetailFifo.deleteMany({
          where: {
            transactionDetail: {
              transactionId: id,
            },
          },
        });

        transaction = await tx.transaction.update({
          where: {
            id,
          },

          data: {
            pelangganId,

            kasirId,

            nomorTransaksi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,

            totalItem,

            totalBayar,

            totalDiskon,

            diBayar,

            metodePembayaran,

            status: status || "COMPLETED",

            completedAt: new Date(),

            details: {
              deleteMany: {},

              create: details.map((item) => ({
                produkId: item.produkId,

                namaProduk: item.namaProduk,

                kodeProduk: item.kodeProduk,

                quantity: item.quantity,

                hargaJual: item.hargaJual,

                totalHarga: item.totalHarga,

                diskon: item.diskon,

                subtotal: item.subtotal,

                hpp: item.hpp,

                laba: item.laba,

                hppStatus: item.hppStatus,

                hargaBeliEstimasi: item.hargaBeliEstimasi,
              })),
            },
          },

          include: {
            details: true,
          },
        });
      }

      //
      // CREATE
      //
      else {
        transaction = await tx.transaction.create({
          data: {
            pelangganId,

            kasirId,

            nomorTransaksi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,

            totalItem,

            totalBayar,

            totalDiskon,

            diBayar,

            metodePembayaran,

            status: status || "COMPLETED",

            completedAt: new Date(),

            details: {
              create: details.map((item) => ({
                produkId: item.produkId,

                namaProduk: item.namaProduk,

                kodeProduk: item.kodeProduk,

                quantity: item.quantity,

                hargaJual: item.hargaJual,

                totalHarga: item.totalHarga,

                diskon: item.diskon,

                subtotal: item.subtotal,

                hpp: item.hpp,

                laba: item.laba,

                hppStatus: item.hppStatus,

                hargaBeliEstimasi: item.hargaBeliEstimasi,
              })),
            },
          },

          include: {
            details: true,
          },
        });
      }

      //
      // create fifo history
      //
      for (const detail of transaction.details) {
        const fifos = fifoDetails.filter(
          (item) => item.produkId === detail.produkId,
        );

        if (fifos.length) {
          await tx.transactionDetailFifo.createMany({
            data: fifos.map((fifo) => ({
              transactionDetailId: detail.id,

              detailBarangMasukId: fifo.detailBarangMasukId,

              quantity: fifo.quantity,

              hargaBeli: fifo.hargaBeli,

              subtotalHpp: fifo.subtotalHpp,
            })),
          });
        }
      }

      return tx.transaction.findUnique({
        where: {
          id: transaction.id,
        },

        select: this.selectFull,
      });
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;
    const responseDetails = _details.map((item) => ({
      ...item,
      produk: {
        ...item.produk,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),
        nama: item.namaProduk,
        kode: item.kodeProduk,
      },
      hpp: Number(item.hpp),
      hargaBeliEstimasi: Number(item.hargaBeliEstimasi),
      hppStatus: item.hppStatus as HPP_STATUS,
      laba: Number(item.laba),
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
    }));
    const pelanggan = { ..._pelanggan, noWa: _pelanggan.noWa };
    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          uangMuka: Number(_tempo.uangMuka),
          totalTagihan: Number(_tempo.totalTagihan),
          tenor: _tempo.tenor,
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
          })),
        }
      : null;
    return toResponseTransaction({
      ...rest,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      diBayar: Number(result.diBayar),
    });
  }

  static async findLastTodayTransaction(): Promise<{
    lastNumber: number;
  } | null> {
    // call db
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.transaction.findFirst({
      where: {
        nomorTransaksi: {
          startsWith: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}`,
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        nomorTransaksi: true,
      },
    });

    if (!result)
      return {
        lastNumber: 0,
      };

    const lastKodeReferensi = result.nomorTransaksi;
    const getLasNumber = lastKodeReferensi?.split("-").pop();

    return {
      lastNumber: Number(getLasNumber),
    };
  }

  //   find transaction by id
  static async findById(id: number): Promise<ResponseTransactionType | null> {
    // call db
    const result = await prisma.transaction.findUnique({
      where: {
        id,
      },
      select: this.selectFull,
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;

    const responseDetails = _details.map((item) => ({
      ...item,
      hpp: Number(item.hpp),
      hargaBeliEstimasi: Number(item.hargaBeliEstimasi),
      laba: Number(item.laba),
      hppStatus: item.hppStatus as HPP_STATUS,
      produk: {
        ...item.produk,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),

        nama: item.namaProduk,
        kode: item.kodeProduk,
      },
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
          tenor: _tempo.tenor,
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
          })),
        }
      : null;

    return toResponseTransaction({
      ...rest,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      diBayar: Number(result.diBayar),
    });
  }

  // find all with pagination
  // static async findAll(
  //   query: PaginationType & {
  //     startDate?: string;
  //     endDate?: string;
  //     status?: TRANSACTION_STATUS_TYPE;
  //   },
  // ): Promise<ResponseTransactionWithMetaType | null> {
  //   // get query
  //   const {
  //     limit = 8,
  //     page = 1,
  //     search,
  //     sort,
  //     endDate,
  //     startDate,
  //     status,
  //   } = query;

  //   // get current page
  //   const currentPage = page < 1 ? 1 : page;

  //   const startDateTime = startDate
  //     ? new Date(`${startDate}T00:00:00.000`)
  //     : undefined;

  //   const endDateTime = endDate
  //     ? new Date(`${endDate}T23:59:59.999`)
  //     : undefined;

  //   // conditional
  //   const conditional: Prisma.TransactionWhereInput = {
  //     ...(search && {
  //       nomorTransaksi: {
  //         startsWith: search,
  //       },
  //     }),
  //     ...(status && {
  //       status,
  //     }),
  //     ...((startDateTime || endDateTime) && {
  //       createdAt: {
  //         ...(startDateTime && {
  //           gte: startDateTime,
  //         }),
  //         ...(endDateTime && {
  //           lte: endDateTime,
  //         }),
  //       },
  //     }),
  //   };

  //   // get total data
  //   const totalData = await prisma.transaction.count({
  //     where: conditional,
  //   });

  //   // total page
  //   const totalPage = Math.ceil(totalData / limit);

  //   // result
  //   const result = await prisma.transaction.findMany({
  //     where: conditional,

  //     skip: (currentPage - 1) * limit,

  //     take: limit,

  //     select: this.select,

  //     orderBy: {
  //       createdAt: (sort ?? "desc") as SORT_ORDER,
  //     },
  //   });

  //   return {
  //     data: result.map((item) => ({
  //       ...item,
  //       totalDiskon: Number(item.totalDiskon),
  //       totalBayar: Number(item.totalBayar),
  //       metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
  //       details: item.details.map((detail) => ({
  //         ...detail,
  //         produk: {
  //           ...detail.produk,
  //           img: generateImgUrl({
  //             filename: detail.produk.img,
  //             folderPath: "produk",
  //           }),
  //           nama: detail.namaProduk,
  //           kode: detail.kodeProduk,
  //         },
  //         quantity: detail.quantity,
  //         harga: Number(detail.hargaJual),
  //         hargaJual: Number(detail.hargaJual),
  //         totalHarga: Number(detail.totalHarga),
  //         diskon: Number(detail.diskon),
  //         subtotal: Number(detail.subtotal),
  //       })),
  //       pelanggan: {
  //         ...item.pelanggan,
  //         noWa: item.pelanggan.noWa,
  //       },
  //       tempo: item.tempo?.id ?? null,
  //       status: item.status as TRANSACTION_STATUS_TYPE,
  //       diBayar: Number(item.diBayar),
  //     })),
  //     meta: {
  //       totalData,
  //       totalPage,
  //       currentPage,
  //       limit,
  //     },
  //   };
  // }

  // find transaksi by pelanggan id
  static async findAllByPelanggan(params: {
    pelangganId: number;
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: TRANSACTION_STATUS_TYPE;
    };
  }): Promise<ResponseTransactionWithMetaType | null> {
    // get query
    const {
      pelangganId,
      query: { limit = 8, page = 1, search, sort, endDate, startDate, status },
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    // conditional
    const conditional: Prisma.TransactionWhereInput = {
      pelangganId,
      ...(search && {
        nomorTransaksi: {
          startsWith: search,
        },
      }),
      ...(status && {
        status,
      }),
      ...((startDateTime || endDateTime) && {
        createdAt: {
          ...(startDateTime && {
            gte: startDateTime,
          }),
          ...(endDateTime && {
            lte: endDateTime,
          }),
        },
      }),
    };

    // get total data
    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    // total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.transaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: this.select,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        totalDiskon: Number(item.totalDiskon),
        totalBayar: Number(item.totalBayar),
        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
        details: item.details.map((detail) => ({
          ...detail,
          hpp: Number(detail.hpp),
          hargaBeliEstimasi: Number(detail.hargaBeliEstimasi),
          laba: Number(detail.laba),
          hppStatus: detail.hppStatus as HPP_STATUS,
          produk: {
            ...detail.produk,
            img: generateImgUrl({
              filename: detail.produk.img,
              folderPath: "produk",
            }),
            nama: detail.namaProduk,
            kode: detail.kodeProduk,
          },
          quantity: detail.quantity,
          harga: Number(detail.hargaJual),
          hargaJual: Number(detail.hargaJual),
          totalHarga: Number(detail.totalHarga),
          diskon: Number(detail.diskon),
          subtotal: Number(detail.subtotal),
        })),
        pelanggan: {
          ...item.pelanggan,
          noWa: item.pelanggan.noWa,
        },
        tempo: item.tempo?.id ?? null,
        status: item.status as TRANSACTION_STATUS_TYPE,
        diBayar: Number(item.diBayar),
      })),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // find struk today by pelanggan id
  static async findTodayByPelanggan(params: {
    pelangganId: number;
  }): Promise<{ kode: string; total: number }[] | null> {
    // call api
    const result = await prisma.transaction.findMany({
      where: {
        pelangganId: params.pelangganId,
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
          lte: new Date(new Date().setHours(23, 59, 59, 999)),
        },
      },
      select: {
        kodeTransaksi: true,
        totalBayar: true,
      },
    });

    if (!result) return null;

    return result.map((item) => ({
      kode: item.kodeTransaksi,
      total: Number(item.totalBayar),
    }));
  }

  // check existing by id
  static async checkExistingById(id: number): Promise<boolean> {
    // call api
    const result = await prisma.transaction.count({
      where: {
        id,
      },
    });

    return result > 0 ? true : false;
  }

  static async ringkasanStatistik(query: {
    startDate?: string | Date;
    endDate?: string | Date;
    metodePembayaran?: PAYMENT_METHOD_TYPE;
  }): Promise<ResponseRingkasanStatistikType | null> {
    const { startDate, endDate, metodePembayaran } = query;

    const startDateTime = startDate
      ? startOfDay(startDate instanceof Date ? startDate : new Date(startDate))
      : undefined;

    const endDateTime = endDate
      ? endOfDay(endDate instanceof Date ? endDate : new Date(endDate))
      : undefined;

    const conditional: Prisma.TransactionWhereInput = {
      ...(metodePembayaran && {
        metodePembayaran,
      }),

      ...(startDateTime && {
        completedAt: {
          gte: startDateTime,
        },
      }),

      ...(endDateTime && {
        completedAt: {
          lte: endDateTime,
        },
      }),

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

    console.log(JSON.stringify(result, null, 2));

    //
    // total transaksi
    //
    const totalTransaksi = result.length;

    // total kerugian barang
    const resultBarangKeluar = await prisma.barangKeluar.findMany({
      where: {
        ...(startDateTime && {
          tanggalKeluar: {
            gte: startDateTime,
          },
        }),

        ...(endDateTime && {
          tanggalKeluar: {
            lte: endDateTime,
          },
        }),

        status: STATUS_INVENTORI_TYPE.POSTED,
      },

      select: {
        detailBarangKeluars: {
          select: {
            jumlahStok: true,
            hargaModalSatuan: true,
          },
        },
      },
    });

    const totalKerugian = resultBarangKeluar.reduce(
      (barangAcc, barang) =>
        barangAcc +
        barang.detailBarangKeluars.reduce(
          (detailAcc, detail) =>
            detailAcc + detail.jumlahStok * detail.hargaModalSatuan,
          0,
        ),
      0,
    );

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

    //
    // transaksi estimasi
    //
    const totalTransaksiEstimasi = result.filter((trx) =>
      trx.details.some((detail) => detail.hppStatus === HPP_STATUS.ESTIMATED),
    ).length;

    //
    // transaksi final
    //
    const totalTransaksiFinal = result.filter((trx) =>
      trx.details.every((detail) => detail.hppStatus === HPP_STATUS.FINAL),
    ).length;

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
    };
  }

  // riwayat transaksi
  static async findRiwayatTransaction(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: PAYMENT_METHOD_TYPE;
      statusTempo?: TEMPO_STATUS_TYPE;
    },
  ): Promise<ResponseRiwayatTransactionType | null> {
    const {
      metodePembayaran,
      endDate,
      limit = 8,
      page = 1,
      search,
      sort,
      startDate,
      statusTempo,
    } = query;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    // conditional
    const conditional: Prisma.TransactionWhereInput = {
      ...(metodePembayaran && {
        metodePembayaran,
      }),
      ...(startDateTime && {
        completedAt: {
          gte: startDateTime,
        },
      }),

      ...(statusTempo && {
        tempo: {
          status: statusTempo,
        },
      }),

      ...(endDateTime && {
        completedAt: {
          lte: endDateTime,
        },
      }),
      ...(search && {
        OR: [
          {
            pelanggan: {
              nama: {
                contains: search,
              },
            },
            nomorTransaksi: {
              contains: search,
            },
          },
        ],
      }),
    };

    // get total data transaction
    const totalData = await prisma.transaction.count({ where: conditional });

    // get total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.transaction.findMany({
      where: conditional,
      select: {
        id: true,
        nomorTransaksi: true,
        completedAt: true,
        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
          },
        },
        totalItem: true,
        totalBayar: true,
        metodePembayaran: true,
        status: true,
        tempo: {
          select: {
            status: true,
          },
        },
      },
      take: limit,
      skip: (currentPage - 1) * limit,
      orderBy: {
        completedAt: sort ? (sort as SORT_ORDER) : "asc",
      },
    });

    return {
      data: result.map((item) => ({
        id: item.id,
        nomorTransaksi: item.nomorTransaksi,
        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
        pelanggan: {
          id: item.pelanggan.id,
          nama: item.pelanggan.nama,
          noWa: item.pelanggan.noWa,
        },
        totalBayar: Number(item.totalBayar),
        totalItem: item.totalItem,
        status: item.status as TRANSACTION_STATUS_TYPE,
        completedAt: item.completedAt,
        statusTempo: item?.tempo?.status as TEMPO_STATUS_TYPE,
      })),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  static async chartOmzet(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseChartType[] | null> {
    const periods = getChartPoints(startDate, endDate);

    const result = await Promise.all(
      periods.map(async (period) => {
        const result = await prisma.transaction.aggregate({
          _sum: {
            totalBayar: true,
          },
          where: {
            createdAt: {
              gte: period.startDate,
              lte: period.endDate,
            },
          },
        });

        return {
          date: period.date,
          value: Number(result._sum.totalBayar ?? 0),
        };
      }),
    );

    return result;
  }
}
