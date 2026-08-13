import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  CreateTransactionForServiceType,
  DataTransaksiBookingForResponseType,
  ResponseFieldTempo,
  ResponseForReturBarang,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseStatistikBookingType,
  ResponseStatistikKebutuhanBarang,
  ResponseStatistikKebutuhanBarangWithMetaType,
  ResponseTransactionType,
  ResponseTransaksiBookingByPelangganType,
  ResponseTransaksiBookingWithPelangganWithMetaType,
  toResponseTransaction,
} from "../models/transaction.model";
import {
  HPP_STATUS,
  INSTALLMENT_STATUS_TYPE,
  KODE_REFERENSI_PREFIX,
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  TEMPO_STATUS_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { ITransactionDetailType } from "../models/transactionDetail.model";

type TransactionDetails = Prisma.TransactionGetPayload<{
  select: typeof TransactionServices.selectFull;
}>["details"];

export class TransactionServices {
  // private static select = {
  //   id: true,
  //   nomorTransaksi: true,
  //   completedAt: true,
  //   pelanggan: {
  //     select: {
  //       id: true,
  //       nama: true,
  //       noWa: true,
  //     },
  //   },
  //   kasir: {
  //     select: {
  //       id: true,
  //       nama: true,
  //     },
  //   },
  //   details: {
  //     select: {
  //       id: true,
  //       produk: {
  //         select: {
  //           id: true,
  //           img: true,
  //         },
  //       },
  //       hpp: true,
  //       laba: true,
  //       hppStatus: true,
  //       hargaBeliEstimasi: true,
  //       namaProduk: true,
  //       kodeProduk: true,
  //       hargaJual: true,
  //       quantity: true,
  //       totalHarga: true,
  //       diskon: true,
  //       subtotal: true,
  //     },
  //   },
  //   totalItem: true,
  //   totalBayar: true,
  //   diBayar: true,
  //   totalDiskon: true,
  //   metodePembayaran: true,
  //   createdAt: true,
  //   updatedAt: true,
  //   status: true,
  //   tempo: {
  //     select: {
  //       id: true,
  //     },
  //   },
  // };

  static selectFull = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
    tanggalBooking: true,
    transactionPayments: {
      select: {
        id: true,
        dibayar: true,
        kembalian: true,
        jenis: true,
        keterangan: true,
        metodePembayaran: true,
        nominal: true,
        createdAt: true,
        kasir: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    },
    pelanggan: {
      select: {
        id: true,
        nama: true,
        noWa: true,
        isActive: true,
      },
    },
    kasir: {
      select: {
        id: true,
        nama: true,
        username: true,
        isActive: true,
      },
    },
    details: {
      select: {
        hpp: true,
        laba: true,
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
        returnDetails: {
          where: {
            returnTransaction: {
              status: RETURN_STATUS.APPROVED,
            },
          },
          select: {
            quantityReturn: true,
          },
        },
      },
    },
    totalItem: true,
    totalBayar: true,
    totalDiskon: true,
    metodePembayaran: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    totalDiBayar: true,
    tempo: {
      select: {
        id: true,
        periode: true,
        totalTagihan: true,
        uangMuka: true,
        jumlahCicilan: true,
        status: true,
        installments: {
          select: {
            id: true,
            cicilanKe: true,
            jatuhTempo: true,
            nominal: true,
            status: true,
          },
        },
      },
    },
  };

  static mapTransactionDetails(
    details: TransactionDetails,
  ): ResponseTransactionType["details"] {
    return details.map((item) => ({
      ...item,
      hpp: Number(item.hpp),
      laba: Number(item.laba),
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
      totalRetur: item.returnDetails.reduce(
        (prev, curr) => prev + curr.quantityReturn,
        0,
      ),
    }));
  }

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
        kasirId,
        id,
        status,
        payment,
      },
    } = params;
    const transactionStatus = status ?? TRANSACTION_STATUS_TYPE.COMPLETED;

    const shouldUpdateStock =
      transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED;

    const shouldProcessFifo =
      transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED;

    const today = dayjs().format("YYYYMMDD");

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      //
      // update batch fifo
      //
      if (shouldProcessFifo) {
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
      }

      //
      // update cache stok
      //
      if (shouldUpdateStock) {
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

            metodePembayaran,

            status: transactionStatus,

            sortDate:
              transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING ||
              transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED
                ? now
                : null,

            tanggalBooking:
              transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING
                ? now
                : null,

            completedAt:
              transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED
                ? now
                : null,

            totalDiBayar: {
              increment: payment?.dibayar ?? 0,
            },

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

            metodePembayaran,

            status: transactionStatus,

            sortDate:
              transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING ||
              transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED
                ? now
                : null,

            tanggalBooking:
              transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING
                ? now
                : null,

            completedAt:
              transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED
                ? now
                : null,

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
      if (shouldProcessFifo) {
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
      }

      // create payment
      if (payment) {
        const nominal = payment.dibayar - payment.kembalian;

        const jenis =
          transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING
            ? TRANSACTION_PAYMENT_STATUS_TYPE.BOOKING_DP
            : metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO
              ? TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP
              : TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN;

        const keterangan =
          transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING ||
          metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO
            ? "Pembayaran Uang DP"
            : "Transaksi selesai";

        const createPayment = await tx.transactionPayment.create({
          data: {
            transactionId: transaction.id,

            kasirId: kasirId ?? 0,

            metodePembayaran:
              payment.metodePembayaran ?? PAYMENT_METHOD_TYPE.CASH,

            dibayar: payment.dibayar,

            kembalian: payment.kembalian,

            nominal,

            jenis,

            keterangan,
          },
        });

        await tx.transaction.update({
          where: {
            id: transaction.id,
          },
          data: {
            totalDiBayar: {
              increment: createPayment.nominal,
            },
          },
        });
      }

      return tx.transaction.findUnique({
        where: {
          id: transaction.id,
        },

        select: {
          ...this.selectFull,
        },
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

    const responseDetails = this.mapTransactionDetails(_details);
    const pelanggan = { ..._pelanggan, noWa: _pelanggan.noWa };
    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          periode: _tempo.periode,
          uangMuka: Number(_tempo.uangMuka),
          totalTagihan: Number(_tempo.totalTagihan),
          jumlahCicilan: _tempo.jumlahCicilan,
          status: _tempo.status as TEMPO_STATUS_TYPE,
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
            status: item.status as INSTALLMENT_STATUS_TYPE,
          })),
        }
      : null;
    return toResponseTransaction({
      ...rest,
      tanggalBooking: result.tanggalBooking,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalDiBayar: Number(result.totalDiBayar),
      paymentTransactions: result.transactionPayments
        ? result.transactionPayments.map((item) => ({
            id: item.id,
            kasir: item.kasir,
            keterangan: item.keterangan,
            metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
            jenis: item.jenis as TRANSACTION_PAYMENT_STATUS_TYPE,
            createdAt: item.createdAt,
            nominal: Number(item.nominal),
            diBayar: Number(item.dibayar ?? 0),
            kembalian: Number(item.kembalian),
          }))
        : undefined,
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
        status: {
          not: TRANSACTION_STATUS_TYPE.CART,
        },
      },
      orderBy: {
        sortDate: "desc",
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

    const responseDetails = this.mapTransactionDetails(_details);

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          periode: _tempo.periode,
          totalTagihan: Number(_tempo.totalTagihan),
          jumlahCicilan: _tempo.jumlahCicilan,
          uangMuka: Number(_tempo.uangMuka),
          status: _tempo.status as TEMPO_STATUS_TYPE,
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
            status: item.status as INSTALLMENT_STATUS_TYPE,
          })),
        }
      : null;

    return toResponseTransaction({
      ...rest,
      tanggalBooking: result.tanggalBooking,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalDiBayar: Number(result.totalDiBayar),
      paymentTransactions: result.transactionPayments
        ? result.transactionPayments.map((item) => ({
            id: item.id,
            kasir: item.kasir,
            keterangan: item.keterangan,
            metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
            jenis: item.jenis as TRANSACTION_PAYMENT_STATUS_TYPE,
            createdAt: item.createdAt,
            nominal: Number(item.nominal),
            diBayar: Number(item.dibayar ?? 0),
            kembalian: Number(item.kembalian),
          }))
        : undefined,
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
      startDate?: string | Date;
      endDate?: string | Date;
      metodePembayaran?: PAYMENT_METHOD_TYPE;
    };
  }): Promise<ResponseRiwayatTransaksiPelangganType | null> {
    const {
      pelangganId,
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

    const currentPage = Math.max(1, page);

    const andConditions: Prisma.TransactionWhereInput[] = [
      {
        pelangganId,
      },
      {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
      },
    ];

    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    if (search) {
      andConditions.push({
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
      });
    }

    if (startDate || endDate) {
      andConditions.push({
        completedAt: {
          ...(startDate && { gte: startDate }),
          ...(endDate && { lte: endDate }),
        },
      });
    }

    const where: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    const totalData = await prisma.transaction.count({
      where,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.transaction.findMany({
      where,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        completedAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        id: true,

        nomorTransaksi: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },

        completedAt: true,

        totalItem: true,

        totalBayar: true,

        metodePembayaran: true,

        status: true,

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
    });

    const totalTransaksi = result.length;

    const totalOmzet = result.reduce(
      (acc, trx) => acc + Number(trx.totalBayar),
      0,
    );

    const totalRataRataTransaksi =
      totalTransaksi === 0 ? 0 : totalOmzet / totalTransaksi;

    const totalItemTerjual = result.reduce(
      (acc, trx) => acc + trx.totalItem,
      0,
    );

    const totalProdukTerjual = new Set(
      result.flatMap((trx) => trx.details.map((detail) => detail.produkId)),
    ).size;

    return {
      data: {
        pelanggan: result[0].pelanggan,

        statistik: {
          totalTransaksi,
          totalOmzet,
          totalRataRataTransaksi,
          totalProdukTerjual,
          totalItemTerjual,
        },

        transaksi: result.map((item) => ({
          id: item.id,
          nomorTransaksi: item.nomorTransaksi,
          pelanggan: item.pelanggan,
          metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
          totalBayar: Number(item.totalBayar),
          totalItem: item.totalItem,
          completedAt: item.completedAt,
          status: item.status as TRANSACTION_STATUS_TYPE,
          statusTempo: item.tempo?.status as TEMPO_STATUS_TYPE,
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

  // check existing by pelanggan id
  static async checkExistingByPelangganId(params: {
    pelangganId: number;
  }): Promise<boolean> {
    // call api
    const result = await prisma.transaction.count({
      where: {
        pelangganId: params.pelangganId,
      },
    });

    return result > 0 ? true : false;
  }

  // riwayat transaksi
  static async findRiwayatTransaction(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: PAYMENT_METHOD_TYPE;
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
    } = query;

    // =====================================================
    // CURRENT PAGE
    // =====================================================

    const currentPage = page < 1 ? 1 : page;

    // =====================================================
    // DATE
    // =====================================================

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    // =====================================================
    // CONDITIONAL
    // =====================================================

    const andConditions: Prisma.TransactionWhereInput[] = [];

    // =====================================================
    // METODE PEMBAYARAN
    // =====================================================

    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    // =====================================================
    // SEARCH
    // =====================================================

    if (search) {
      andConditions.push({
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
      });
    }

    // =====================================================
    // FILTER TANGGAL
    // =====================================================

    if (startDateTime || endDateTime) {
      const completedDate = {
        ...(startDateTime && {
          gte: startDateTime,
        }),

        ...(endDateTime && {
          lte: endDateTime,
        }),
      };

      andConditions.push({
        status: {
          not: TRANSACTION_STATUS_TYPE.BOOKING,
        },

        completedAt: completedDate,
      });
    }

    // =====================================================
    // WHERE
    // =====================================================

    const conditional: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    // =====================================================
    // GET TRANSACTIONS
    // =====================================================

    const transactions = await prisma.transaction.findMany({
      where: conditional,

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

        tempo: {
          select: {
            status: true,
          },
        },
      },

      // Transaksi terbaru berada di depan
      orderBy: {
        sortDate: sort ? (sort as SORT_ORDER) : "desc",
      },
    });

    // =====================================================
    // GROUP BY PELANGGAN
    // =====================================================

    const latestByPelanggan = new Map<number, (typeof transactions)[number]>();

    for (const transaction of transactions) {
      const pelangganId = transaction.pelanggan?.id;

      if (!pelangganId) {
        continue;
      }

      // Karena sudah diurutkan berdasarkan sortDate,
      // transaksi pertama adalah transaksi yang dipilih
      // untuk pelanggan tersebut.
      if (!latestByPelanggan.has(pelangganId)) {
        latestByPelanggan.set(pelangganId, transaction);
      }
    }

    // =====================================================
    // HASIL GROUP
    // =====================================================

    const groupedResult = Array.from(latestByPelanggan.values());

    // =====================================================
    // SORT HASIL AKHIR
    // =====================================================

    groupedResult.sort((a, b) => {
      const dateA = a.sortDate?.getTime() ?? 0;
      const dateB = b.sortDate?.getTime() ?? 0;

      return sort === "asc" ? dateA - dateB : dateB - dateA;
    });

    // =====================================================
    // TOTAL DATA
    // =====================================================

    const totalData = groupedResult.length;

    const totalPage = Math.ceil(totalData / limit);

    // =====================================================
    // PAGINATION
    // =====================================================

    const startIndex = (currentPage - 1) * limit;

    const result = groupedResult.slice(startIndex, startIndex + limit);

    // =====================================================
    // NO DATA
    // =====================================================

    if (result.length === 0) {
      return null;
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return {
      data: result.map((item) => ({
        id: item.id,

        nomorTransaksi: item.nomorTransaksi,

        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

        pelanggan: item.pelanggan,

        kasir: item.kasir,

        totalBayar: Number(item.totalBayar),

        totalItem: item.totalItem,

        status: item.status as TRANSACTION_STATUS_TYPE,

        completedAt: item.completedAt,
      })),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // riwayat transaksi
  static async findBookingWithPelanggan(
    query: PaginationType,
  ): Promise<ResponseTransaksiBookingWithPelangganWithMetaType | null> {
    const { limit = 8, page = 1, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    //
    // kondisi transaksi booking
    //
    const transactionWhere: Prisma.TransactionWhereInput = {
      status: TRANSACTION_STATUS_TYPE.BOOKING,
    };

    //
    // kondisi pelanggan
    //
    const conditional: Prisma.PelangganWhereInput = {
      transactions: {
        some: transactionWhere,
      },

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

    const totalData = await prisma.pelanggan.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.pelanggan.findMany({
      where: conditional,

      take: limit,

      skip: (currentPage - 1) * limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        id: true,

        nama: true,

        noWa: true,

        transactions: {
          where: transactionWhere,

          select: {
            totalItem: true,
            status: true,

            details: {
              select: {
                quantity: true,
              },
            },
          },
        },
      },
    });

    const data: DataTransaksiBookingForResponseType[] = result.map(
      (pelanggan) => {
        let totalItemBooking = pelanggan.transactions.reduce(
          (total, trx) => total + trx.totalItem,
          0,
        );

        return {
          id: pelanggan.id,

          pelanggan: {
            id: pelanggan.id,
            nama: pelanggan.nama,
            noWa: pelanggan.noWa,
          },

          totalTransaksiBooking: pelanggan.transactions.length,

          totalItemBooking,

          status: result?.[0].transactions?.[0]
            ?.status as TRANSACTION_STATUS_TYPE,
        };
      },
    );

    return {
      data,

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // statistik transaksi booking
  static async statistikTransaksiBooking(params: {
    pelangganId?: number;
  }): Promise<ResponseStatistikBookingType | null> {
    const result = await prisma.transaction.findMany({
      where: {
        ...(params.pelangganId && { pelangganId: params.pelangganId }),
        status: TRANSACTION_STATUS_TYPE.BOOKING,
      },

      select: {
        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },
        totalItem: true,

        totalBayar: true,

        totalDiBayar: true,

        details: {
          select: {
            quantity: true,
          },
        },
      },
    });

    let totalItemBooking = 0;

    let estimasiOmzet = 0;
    let kasMasuk = 0;
    let sisaPembayaran = 0;

    for (const transaction of result) {
      totalItemBooking += transaction.totalItem;

      estimasiOmzet += Number(transaction.totalBayar);

      kasMasuk += Number(transaction.totalDiBayar);

      sisaPembayaran += Math.max(
        0,
        Number(transaction.totalBayar) - Number(transaction.totalDiBayar),
      );
    }

    return {
      totalBooking: result.length,

      totalItemBooking,

      estimasiOmzet,

      kasMasuk,

      sisaPembayaran,
    };
  }

  static async findRiwayatTransaksiBookingByPelanggan(params: {
    pelangganId: number;
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: PAYMENT_METHOD_TYPE;
      statusTempo?: TEMPO_STATUS_TYPE;
    };
  }): Promise<ResponseTransaksiBookingByPelangganType | null> {
    const {
      pelangganId,
      query: {
        limit = 8,
        page = 1,
        search,
        sort,
        startDate,
        endDate,
        metodePembayaran,
        statusTempo,
      },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    const andConditions: Prisma.TransactionWhereInput[] = [
      {
        pelangganId,
      },
      {
        status: TRANSACTION_STATUS_TYPE.BOOKING,
      },
    ];

    // Metode pembayaran
    if (metodePembayaran) {
      andConditions.push({
        metodePembayaran,
      });
    }

    // Status tempo
    if (metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO && statusTempo) {
      andConditions.push({
        tempo: {
          status: statusTempo,
        },
      });
    }

    // Search
    if (search) {
      andConditions.push({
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
      });
    }

    // Filter tanggal booking
    if (startDateTime || endDateTime) {
      andConditions.push({
        tanggalBooking: {
          ...(startDateTime && {
            gte: startDateTime,
          }),
          ...(endDateTime && {
            lte: endDateTime,
          }),
        },
      });
    }

    const where: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    const totalData = await prisma.transaction.count({
      where,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.transaction.findMany({
      where,

      take: limit,

      skip: (currentPage - 1) * limit,

      orderBy: {
        sortDate: (sort ?? "asc") as SORT_ORDER,
      },

      select: {
        id: true,

        nomorTransaksi: true,

        completedAt: true,

        tanggalBooking: true,

        totalItem: true,

        totalBayar: true,

        metodePembayaran: true,

        totalDiBayar: true,

        details: {
          select: {
            quantity: true,
          },
        },

        tempo: {
          select: {
            status: true,
          },
        },
      },
    });

    return {
      data: {
        transaksi: result.map((item) => ({
          id: item.id,

          nomorTransaksi: item.nomorTransaksi,

          completedAt: item.completedAt,

          tanggalBooking: item.tanggalBooking,

          totalItem: item.totalItem,

          totalDiBayar: Number(item.totalDiBayar),

          totalBayar: Number(item.totalBayar),

          metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

          statusTempo: item.tempo?.status as TEMPO_STATUS_TYPE | undefined,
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

  // update total bayar and diskon
  static async updateTotalBayarAndDiskon(params: {
    transactionId: number;
    totalBayar: number;
    totalDiskon: number;
  }): Promise<boolean> {
    const { transactionId, totalBayar, totalDiskon } = params;

    const result = await prisma.transaction.update({
      where: {
        id: transactionId,
      },
      data: {
        totalBayar,
        totalDiskon,
      },
      select: {
        id: true,
      },
    });

    return !!result.id;
  }
  static async kebutuhanBarang(
    transactionId?: number,
  ): Promise<ResponseStatistikKebutuhanBarang[] | null> {
    const where: Prisma.TransactionDetailWhereInput = {
      transaction: {
        status: TRANSACTION_STATUS_TYPE.BOOKING,
        ...(transactionId !== undefined && {
          id: transactionId,
        }),
      },
    };

    const bookingDetails = await prisma.transactionDetail.groupBy({
      by: ["produkId"],
      where,
      _sum: {
        quantity: true,
      },
    });

    if (!bookingDetails.length) {
      return [];
    }

    const produkIds = bookingDetails.map((item) => item.produkId);

    const produks = await prisma.produk.findMany({
      where: {
        id: {
          in: produkIds,
        },
      },
      select: {
        id: true,
        nama: true,
        kode: true,
        stok: true,
      },
    });

    if (!produks.length) {
      return [];
    }

    const produkMap = new Map(produks.map((produk) => [produk.id, produk]));

    return bookingDetails
      .map((detail) => {
        const produk = produkMap.get(detail.produkId);

        if (!produk) {
          return null;
        }

        const stokBooking = detail._sum.quantity ?? 0;
        const stokTersedia = produk.stok;
        const totalKebutuhanStok = Math.max(stokBooking - stokTersedia, 0);

        return {
          produk: {
            id: produk.id,
            nama: produk.nama,
            kode: produk.kode,
            stokBooking,
            stokTersedia,
            totalKebutuhanStok,
          },
          siapKirim: stokTersedia >= stokBooking,
        };
      })
      .filter((item): item is ResponseStatistikKebutuhanBarang => item !== null)
      .sort(
        (a, b) => b.produk.totalKebutuhanStok - a.produk.totalKebutuhanStok,
      );
  }
  // statistik kebutuhan barang
  static async kebutuhanBarangWithMeta(
    query: PaginationType & {
      kategori?: number;
    },
    noLimit?: boolean,
  ): Promise<ResponseStatistikKebutuhanBarangWithMetaType> {
    const { kategori, search, sort = "desc", page = 1, limit = 10 } = query;

    const currentPage = Math.max(page, 1);
    const offset = (currentPage - 1) * limit;

    const where = Prisma.sql`
    WHERE 1 = 1
    ${kategori ? Prisma.sql`AND p.kategoriId = ${kategori}` : Prisma.empty}
    ${
      search
        ? Prisma.sql`
            AND (
              p.nama LIKE ${`%${search}%`}
              OR p.kode LIKE ${`%${search}%`}
              OR k.nama LIKE ${`%${search}%`}
            )
          `
        : Prisma.empty
    }
  `;

    const orderBy =
      sort === "asc"
        ? Prisma.sql`ORDER BY totalKebutuhanStok ASC`
        : Prisma.sql`ORDER BY totalKebutuhanStok DESC`;

    const pagination = noLimit
      ? Prisma.empty
      : Prisma.sql`
        LIMIT ${limit}
        OFFSET ${offset}
      `;

    const data = await prisma.$queryRaw<
      {
        id: number;
        nama: string;
        kode: string;
        stokBooking: number;
        stokTersedia: number;
        totalKebutuhanStok: number;
        img: string;
        kategori: string | null;
        stokMinimum: number;
        isActive: boolean;
      }[]
    >(Prisma.sql`
  SELECT
    p.id,
    p.nama,
    p.kode,

    SUM(td.quantity) AS stokBooking,

    p.stok AS stokTersedia,

    GREATEST(
      SUM(td.quantity) - p.stok,
      0
    ) AS totalKebutuhanStok,

    p.img,
    p.stokMinimum,
    p.isActive,
    k.nama AS kategori

  FROM transaction_details td

  INNER JOIN transactions t
    ON t.id = td.transactionId

  INNER JOIN produk p
    ON p.id = td.produkId

  LEFT JOIN kategori_produk k
    ON k.id = p.kategoriId

  ${where}

  AND t.status = ${TRANSACTION_STATUS_TYPE.BOOKING}

  GROUP BY
    p.id,
    p.nama,
    p.kode,
    p.stok,
    p.img,
    p.stokMinimum,
    p.isActive,
    k.nama

  ${orderBy}

  ${pagination}
`);

    const [{ total }] = await prisma.$queryRaw<{ total: bigint }[]>(
      Prisma.sql`
      SELECT COUNT(*) AS total
      FROM (
        SELECT p.id
        FROM transaction_details td
        INNER JOIN produk p
          ON p.id = td.produkId
        LEFT JOIN kategori_produk k
          ON k.id = p.kategoriId

        ${where}

        GROUP BY p.id
      ) t
    `,
    );

    const totalData = Number(total);
    const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);

    return {
      data: data.map((item) => ({
        ...item,
        img: generateImgUrl({
          filename: item?.img ?? "",
          folderPath: "produk",
        }),
        kategori: item.kategori ?? "",
        stokBooking: Number(item.stokBooking),
        stokTersedia: Number(item.stokTersedia),
        totalKebutuhanStok: Number(item.totalKebutuhanStok),
      })),

      meta: {
        currentPage: noLimit ? 1 : currentPage,
        limit: noLimit ? totalData : limit,
        totalData,
        totalPage,
      },
    };
  }

  // find transaction
  static async findTransactionForReturn(params: { id: number }): Promise<{
    id: number;
    status: TRANSACTION_STATUS_TYPE;
    nomorTransaksi: string;
    details: { id: number; produkId: number; quantity: number }[];
  } | null> {
    const result = await prisma.transaction.findUnique({
      where: {
        id: params.id,
      },
      select: {
        id: true,
        status: true,
        nomorTransaksi: true,
        details: {
          select: {
            id: true,
            produkId: true,
            quantity: true,
          },
        },
      },
    });

    if (!result) return null;

    return {
      ...result,
      nomorTransaksi: result.nomorTransaksi ?? "",
      status: result.status as TRANSACTION_STATUS_TYPE,
      details: result.details.map((item) => ({
        ...item,
        produkId: Number(item.produkId),
        quantity: Number(item.quantity),
      })),
    };
  }

  static async findDetailForReturBarang(
    id: number,
  ): Promise<ResponseForReturBarang | null> {
    const result = await prisma.transaction.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        nomorTransaksi: true,
        completedAt: true,
        status: true,
        kasir: {
          select: {
            id: true,
            nama: true,
            username: true,
            isActive: true,
            role: true,
          },
        },
        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },
        details: {
          select: {
            hpp: true,
            laba: true,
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
            returnDetails: {
              where: {
                returnTransaction: {
                  status: RETURN_STATUS.APPROVED,
                },
              },
              select: {
                quantityReturn: true,
              },
            },
          },
        },
      },
    });

    if (!result) return null;

    const { details: _details, kasir, pelanggan, ...rest } = result;

    const responseDetails = this.mapTransactionDetails(_details);

    return {
      ...rest,
      status: result.status as TRANSACTION_STATUS_TYPE,
      kasir,
      pelanggan,
      details: responseDetails,
    };
  }

  // find transaksi by pelanggan id
  static async findAllByPelangganForExport(params: {
    pelangganId: number;
    query: {
      startDate?: string | Date;
      endDate?: string | Date;
    };
  }): Promise<Pick<ResponseRiwayatTransaksiPelangganType, "data"> | null> {
    const {
      pelangganId,
      query: { startDate, endDate },
    } = params;

    const andConditions: Prisma.TransactionWhereInput[] = [
      {
        pelangganId,
      },
      {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
      },
    ];

    if (startDate || endDate) {
      andConditions.push({
        completedAt: {
          ...(startDate && { gte: startDate }),
          ...(endDate && { lte: endDate }),
        },
      });
    }

    const where: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    const totalData = await prisma.transaction.count({
      where,
    });

    const result = await prisma.transaction.findMany({
      where,

      select: {
        id: true,

        nomorTransaksi: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },

        completedAt: true,

        totalItem: true,

        totalBayar: true,

        metodePembayaran: true,

        status: true,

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
    });

    const totalTransaksi = result.length;

    const totalOmzet = result.reduce(
      (acc, trx) => acc + Number(trx.totalBayar),
      0,
    );

    const totalRataRataTransaksi =
      totalTransaksi === 0 ? 0 : totalOmzet / totalTransaksi;

    const totalItemTerjual = result.reduce(
      (acc, trx) => acc + trx.totalItem,
      0,
    );

    const totalProdukTerjual = new Set(
      result.flatMap((trx) => trx.details.map((detail) => detail.produkId)),
    ).size;

    return {
      data: {
        pelanggan: result[0].pelanggan,

        statistik: {
          totalTransaksi,
          totalOmzet,
          totalRataRataTransaksi,
          totalProdukTerjual,
          totalItemTerjual,
        },

        transaksi: result.map((item) => ({
          id: item.id,
          nomorTransaksi: item.nomorTransaksi,
          pelanggan: item.pelanggan,
          metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
          totalBayar: Number(item.totalBayar),
          totalItem: item.totalItem,
          completedAt: item.completedAt,
          status: item.status as TRANSACTION_STATUS_TYPE,
          statusTempo: item.tempo?.status as TEMPO_STATUS_TYPE,
        })),
      },
    };
  }
}
