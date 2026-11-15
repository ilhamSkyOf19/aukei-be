import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  ServiceCreateTransactionType,
  ResponseTransaksiBookingDataType,
  ResponseTempoFieldType,
  ResponseTransactionForReturType,
  ResponsePilihPelangganType,
  ResponseTransactionDetailType,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseStatistikBookingType,
  ResponseStatistikKebutuhanBarangType,
  ResponseStatistikKebutuhanBarangWithMetaType,
  ResponseTransactionType,
  ResponseTransaksiBookingByPelangganType,
  ResponseTransaksiBookingWithPelangganWithMetaType,
  ResponseTransaksiDraftType,
  ServiceAddTransactionDetailType,
  RequestUpdateTransactionPaymentType,
  RequestUpdateTransactionDetailType,
  ResponseUpdateUangMukaBookingType,
  ServiceUpdateUangMukaBookingType,
} from "../models/transaction.model";
import {
  HPP_STATUS,
  INSTALLMENT_STATUS_TYPE,
  KODE_REFERENSI_PREFIX,
  PAYMENT_METHOD_TYPE,
  RETURN_STATUS,
  STATUS_INVENTORI_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { AppError } from "../types/response.type";
import { ResponseTempoWithInstallmentType } from "../models/tempo.model";
import { ResponseTempoInstallmentType } from "../models/tempoInstallment.model";
import { isMoreThanDays } from "../helpers/date";
import {
  getApprovedReturns,
  getBarangKeluarStatistics,
  hitungStatistikTransaction,
  statistikTransactionSelect,
} from "../utils/hitungStatistikTransaction";
import {
  hitungStatistikRiwayatPelanggan,
  toRiwayatPelangganStatisticItem,
} from "../utils/statistikTransactionPelanggan";
import { ResponseUpdateStatusReturnTransactionType } from "../models/return.model";

type TransactionDetails = Prisma.TransactionGetPayload<{
  select: typeof TransactionServices.selectFull;
}>["details"];

export class TransactionServices {
  private static async recalculateTransaction(
    tx: Prisma.TransactionClient,
    transactionId: number,
  ) {
    const details = await tx.transactionDetail.findMany({
      where: {
        transactionId,
      },
      select: {
        quantity: true,
        totalHarga: true,
        diskon: true,
      },
    });

    const totalItem = details.reduce(
      (total, detail) => total + Number(detail.quantity),
      0,
    );

    const totalDiskon = details.reduce(
      (total, detail) => total + Number(detail.diskon),
      0,
    );

    const totalBayar = details.reduce(
      (total, detail) => total + Number(detail.totalHarga),
      0,
    );

    const transaction = await tx.transaction.update({
      where: {
        id: transactionId,
      },
      data: {
        totalItem,
        totalDiskon,
        totalBayar,
      },
    });

    return transaction;
  }

  // utils/statistikTransaction.util.ts

  statistikTransactionSelect = {
    id: true,
    nomorTransaksi: true,
    totalItem: true,
    totalBayar: true,
    ongkir: true,
    metodePembayaran: true,
    status: true,
    completedAt: true,
    sortDate: true,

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

  static async getHargaJualTerakhirMap(
    pelangganId: number | null,
    produkIds: number[],
    excludeTransactionId?: number,
  ): Promise<Map<number, number>> {
    if (!pelangganId || produkIds.length === 0) {
      return new Map();
    }

    const lastHargaJual = await prisma.transactionDetail.findMany({
      where: {
        produkId: {
          in: [...new Set(produkIds)],
        },
        transaction: {
          pelangganId,
          status: TRANSACTION_STATUS_TYPE.COMPLETED,
          ...(excludeTransactionId && {
            id: {
              not: excludeTransactionId,
            },
          }),
        },
      },
      orderBy: [
        {
          transaction: {
            completedAt: "desc",
          },
        },
        {
          transaction: {
            id: "desc",
          },
        },
      ],
      select: {
        produkId: true,
        hargaJual: true,
      },
    });

    const hargaJualTerakhirMap = new Map<number, number>();

    for (const item of lastHargaJual) {
      if (!hargaJualTerakhirMap.has(item.produkId)) {
        hargaJualTerakhirMap.set(item.produkId, Number(item.hargaJual));
      }
    }

    return hargaJualTerakhirMap;
  }

  static selectFull = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
    tanggalBooking: true,
    ongkir: true,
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
            hargaModalRataRata: true,
            hargaPpn: true,
            hargaJual: true,
            kategori: {
              select: {
                nama: true,
              },
            },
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
  } satisfies Prisma.TransactionSelect;

  static mapTransactionDetails(
    details: TransactionDetails,
    hargaJualTerakhirMap: Map<number, number> = new Map(),
  ): ResponseTransactionType["details"] {
    return details.map((item) => ({
      id: item.id,
      hpp: Number(item.hpp),
      laba: Number(item.laba),

      produk: {
        id: item.produk.id,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),
        hargaModalRataRata: Number(item.produk.hargaModalRataRata),
        nama: item.namaProduk,
        hargaPpn: Number(item.produk.hargaPpn),
        kode: item.kodeProduk,
      },

      kategori: item.produk.kategori.nama,

      quantity: Number(item.quantity),

      hargaJualOld: Number(item.produk.hargaJual),
      hargaJual: Number(item.hargaJual),

      // Harga transaksi terakhir pelanggan.
      hargaJualTerakhir: hargaJualTerakhirMap.get(item.produk.id) ?? 0,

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
    req: ServiceCreateTransactionType & {
      bookingDiBayarLunas: boolean;
    };
  }): Promise<ResponseTransactionType | null> {
    const {
      req: {
        details,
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
        bookingDiBayarLunas,
      },
    } = params;

    const transactionStatus = status ?? TRANSACTION_STATUS_TYPE.COMPLETED;

    /**
     * Stok hanya berkurang ketika transaksi benar-benar COMPLETED.
     *
     * BOOKING:
     * - belum mengurangi stok
     *
     * CART:
     * - belum mengurangi stok
     *
     * DRAFT:
     * - belum mengurangi stok
     */
    const shouldUpdateStock =
      transactionStatus === TRANSACTION_STATUS_TYPE.COMPLETED;

    let ongkir = 0;

    const today = dayjs().format("YYYYMMDD");

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      // ==================================================
      // VALIDASI TRANSACTION DRAFT
      // ==================================================

      if (id) {
        const existingTransaction = await tx.transaction.findUnique({
          where: {
            id,
          },

          select: {
            id: true,
            status: true,
            metodePembayaran: true,
            ongkir: true,
          },
        });

        if (!existingTransaction) {
          throw new AppError("Transaksi tidak ditemukan", 404);
        }

        if (existingTransaction.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
          throw new AppError(
            "Transaksi sudah diselesaikan dan tidak dapat diproses ulang",
            400,
          );
        }

        ongkir = Number(existingTransaction.ongkir);
      }

      // ==================================================
      // TEMPO
      // ==================================================

      /**
       * Jika transaksi menggunakan TEMPO dan berasal
       * dari DRAFT, data Tempo harus sudah tersedia.
       */
      if (metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO && id) {
        const existingTempo = await tx.tempo.findUnique({
          where: {
            transactionId: id,
          },

          select: {
            id: true,
          },
        });

        if (!existingTempo) {
          throw new AppError("Data tempo transaksi tidak ditemukan", 400);
        }
      }

      // ==================================================
      // UPDATE STOK
      // ==================================================

      /**
       * NON-FIFO
       *
       * Tidak ada lagi:
       * - detailBarangMasuk
       * - batch
       * - fifoUpdates
       * - fifoDetails
       * - transactionDetailFifo
       *
       * Stok produk langsung dikurangi berdasarkan
       * quantity transaksi.
       */
      if (shouldUpdateStock) {
        for (const item of details) {
          const updateStock = await tx.produk.updateMany({
            where: {
              id: item.produkId,

              // Pastikan stok tidak menjadi negatif.
              stok: {
                gte: item.quantity,
              },
            },

            data: {
              stok: {
                decrement: item.quantity,
              },
            },
          });

          if (updateStock.count === 0) {
            throw new AppError(`${item.namaProduk} stok tidak mencukupi.`, 400);
          }
        }
      }

      // ==================================================
      // TRANSACTION
      // ==================================================

      let transaction;

      // ==================================================
      // UPDATE DRAFT
      // ==================================================

      if (id) {
        transaction = await tx.transaction.update({
          where: {
            id,
          },

          data: {
            pelangganId,

            kasirId,

            nomorTransaksi:
              `${KODE_REFERENSI_PREFIX.BRAND}-` +
              `${KODE_REFERENSI_PREFIX.TRANSAKSI}-` +
              `${today}-${nomorTransaksi}`,

            totalItem,

            totalBayar: totalBayar + ongkir,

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

            /**
             * totalDiBayar tidak diubah di sini.
             *
             * Perubahannya hanya dilakukan melalui
             * transactionPayment di bawah.
             */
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

                /**
                 * HPP NON-FIFO
                 *
                 * Nilai ini sudah dihitung sebelumnya
                 * oleh TransactionControllers.details()
                 * berdasarkan:
                 *
                 * quantity × hargaModalRataRata
                 */
                hpp: item.hpp,

                /**
                 * Laba:
                 *
                 * subtotal - hpp
                 */
                laba: item.laba,
              })),
            },
          },

          include: {
            details: true,
          },
        });
      }

      // ==================================================
      // VALIDASI TRANSACTION
      // ==================================================

      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
      }

      // ==================================================
      // CREATE PAYMENT
      // ==================================================

      /**
       * Payment dibuat setelah transaction berhasil.
       *
       * Untuk TEMPO:
       * - TEMPO_DP dibuat ketika Tempo dibuat
       * - pembayaran di sini adalah pembayaran pelunasan
       *
       * Untuk BOOKING:
       * - payment berjenis BOOKING_DP
       *
       * Untuk COMPLETED:
       * - payment berjenis PELUNASAN
       */
      if (payment) {
        const nominal = payment.dibayar - payment.kembalian;

        const jenis =
          transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING
            ? TRANSACTION_PAYMENT_STATUS_TYPE.BOOKING_DP
            : TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN;

        const keterangan =
          transactionStatus === TRANSACTION_STATUS_TYPE.BOOKING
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

        // ==============================================
        // UPDATE TOTAL DIBAYAR
        // ==============================================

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
      } else if (bookingDiBayarLunas) {
        // update payment terakhir
        await tx.transactionPayment.updateMany({
          where: {
            transactionId: transaction.id,
          },
          data: {
            jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
            keterangan: "Transaksi selesai",
          },
        });
      }

      // ==================================================
      // GET FINAL TRANSACTION
      // ==================================================

      return tx.transaction.findUnique({
        where: {
          id: transaction.id,
        },

        select: {
          ...this.selectFull,
        },
      });
    });

    // ==================================================
    // RESULT
    // ==================================================

    if (!result) {
      return null;
    }

    // ==================================================
    // DESTRUCTURE
    // ==================================================

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;

    // ==================================================
    // RESPONSE DETAILS
    // ==================================================

    const responseDetails = this.mapTransactionDetails(_details);

    // ==================================================
    // RESPONSE PELANGGAN
    // ==================================================

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    // ==================================================
    // RESPONSE TEMPO
    // ==================================================

    const responseTempo: ResponseTempoFieldType | null = _tempo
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

    // ==================================================
    // FINAL RESPONSE
    // ==================================================

    return {
      ...rest,

      ongkir: Number(result.ongkir),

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
    };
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
      select: {
        ...this.selectFull,
        details: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            hpp: true,
            laba: true,
            id: true,
            produk: {
              select: {
                id: true,
                img: true,
                hargaModalRataRata: true,
                hargaPpn: true,
                hargaJual: true,
                kategori: {
                  select: {
                    nama: true,
                  },
                },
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

    const hargaJualTerakhirMap = await this.getHargaJualTerakhirMap(
      result.pelanggan?.id ?? null,
      result.details.map((item) => item.produk.id),
      result.id,
    );

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;

    const responseDetails = this.mapTransactionDetails(
      _details,
      hargaJualTerakhirMap,
    );

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo: ResponseTempoFieldType | null = _tempo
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

    return {
      ...rest,
      ongkir: Number(result.ongkir),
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
    };
  }

  static async findAllByPelanggan(params: {
    pelangganId: number;
    query: PaginationType & {
      metodePembayaran?: PAYMENT_METHOD_TYPE;
    };
  }): Promise<ResponseRiwayatTransaksiPelangganType | null> {
    const {
      pelangganId,
      query: { limit = 8, page = 1, search, sort, metodePembayaran },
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
    // CONDITIONS TRANSAKSI
    // Khusus daftar transaksi yang ditampilkan
    // =====================================================

    const andConditions: Prisma.TransactionWhereInput[] = [
      {
        pelangganId,
      },
      {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
      },
    ];

    // =====================================================
    // FILTER METODE PEMBAYARAN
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

    // =====================================================
    // WHERE TRANSAKSI
    // =====================================================

    const where: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    // =====================================================
    // TOTAL DATA
    // Mengikuti filter daftar transaksi
    // =====================================================

    const totalData = await prisma.transaction.count({
      where,
    });

    const totalPage = Math.ceil(totalData / limit);

    // =====================================================
    // GET TRANSACTIONS
    // Mengikuti filter dan pagination
    // =====================================================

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

    // =====================================================
    // STATISTIK GLOBAL PELANGGAN
    // Tidak terpengaruh search, metodePembayaran,
    // page, limit, maupun sort
    // =====================================================

    const transaksiStatistik = await prisma.transaction.findMany({
      where: {
        pelangganId,

        status: TRANSACTION_STATUS_TYPE.COMPLETED,
      },

      select: {
        id: true,
        nomorTransaksi: true,
        completedAt: true,
        totalItem: true,
        totalBayar: true,
        metodePembayaran: true,
        status: true,

        details: {
          select: {
            produkId: true,
          },
        },
      },
    });

    const statistik = hitungStatistikRiwayatPelanggan(
      toRiwayatPelangganStatisticItem(transaksiStatistik),
    );

    // =====================================================
    // RESPONSE
    // =====================================================

    return {
      data: {
        pelanggan,

        statistik,

        transaksi: result.map((item) => ({
          id: item.id,

          nomorTransaksi: item.nomorTransaksi,

          pelanggan,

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

  static async findRiwayatTransaction(
    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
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
        sortDate,
      });
    }

    // =====================================================
    // WHERE
    // =====================================================

    const conditional: Prisma.TransactionWhereInput = {
      AND: andConditions,
    };

    // =====================================================
    // TOTAL DATA
    // =====================================================

    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // =====================================================
    // GET TRANSACTIONS CURRENT PAGE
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
        ongkir: true,
        metodePembayaran: true,
        status: true,

        tempo: {
          select: {
            status: true,
          },
        },
      },

      orderBy: {
        sortDate: (sort as SORT_ORDER) || "desc",
      },

      take: limit,

      skip: (currentPage - 1) * limit,
    });

    // =====================================================
    // GET ALL TRANSACTIONS FOR STATISTICS
    //
    // Statistik:
    // COMPLETED + BOOKING
    //
    // Query detail statistik sudah dipindahkan
    // ke utility bersama.
    // =====================================================

    const statisticTransactions = await getTransactionStatistics(conditional);

    // =====================================================
    // TRANSACTION IDS
    // =====================================================

    const statisticTransactionIds = statisticTransactions.map(
      (transaction) => transaction.id,
    );

    // =====================================================
    // GET APPROVED RETURN
    // =====================================================

    const returns = await getApprovedReturns(statisticTransactionIds);

    // =====================================================
    // GET BARANG KELUAR
    // =====================================================

    const resultBarangKeluar = await getBarangKeluarStatistics({
      startDate,
      endDate,
    });

    // =====================================================
    // HITUNG STATISTIK
    //
    // Semua kalkulasi:
    //
    // - omzet
    // - modal
    // - laba
    // - kas masuk
    // - piutang
    // - retur
    // - item terjual
    // - produk terjual
    // - ongkir
    //
    // dilakukan di satu tempat.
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
      data: transactions.map((item) => ({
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

      statistik,
    };
  }

  // riwayat transaksi
  static async findBookingWithPelanggan(
    query: PaginationType,
  ): Promise<ResponseTransaksiBookingWithPelangganWithMetaType | null> {
    const { limit = 8, page = 1, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    // ============================================================
    // KONDISI TRANSAKSI BOOKING
    // ============================================================
    const transactionWhere: Prisma.TransactionWhereInput = {
      status: TRANSACTION_STATUS_TYPE.BOOKING,
    };

    // ============================================================
    // SEARCH PELANGGAN
    // ============================================================
    const conditional: Prisma.TransactionWhereInput = {
      ...transactionWhere,

      ...(search && {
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
      }),
    };

    // ============================================================
    // TOTAL DATA
    // 1 DATA = 1 TRANSAKSI BOOKING
    // ============================================================
    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ============================================================
    // GET TRANSACTIONS
    // ============================================================
    const result = await prisma.transaction.findMany({
      where: conditional,

      take: limit,

      skip: (currentPage - 1) * limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        id: true,

        totalItem: true,

        status: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
          },
        },

        details: {
          select: {
            quantity: true,
          },
        },
      },
    });

    // ============================================================
    // MAPPING
    // 1 TRANSAKSI = 1 DATA
    // ============================================================
    const data: ResponseTransaksiBookingDataType[] = result.map(
      (transaction) => {
        const totalItemBooking = transaction.details.reduce(
          (total, detail) => total + detail.quantity,
          0,
        );

        return {
          id: transaction.id,

          pelanggan: {
            id: transaction.pelanggan.id,
            nama: transaction.pelanggan.nama,
            noWa: transaction.pelanggan.noWa,
          },

          totalTransaksiBooking: 1,

          totalItemBooking,

          status: transaction.status as TRANSACTION_STATUS_TYPE,
        };
      },
    );

    // ============================================================
    // RETURN
    // ============================================================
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
      startDate?: Date;
      endDate?: Date;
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
    if (startDate || endDate) {
      andConditions.push({
        tanggalBooking: {
          ...(startDate && {
            gte: startDate,
          }),
          ...(endDate && {
            lte: endDate,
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
  ): Promise<ResponseStatistikKebutuhanBarangType[] | null> {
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
      .filter(
        (item): item is ResponseStatistikKebutuhanBarangType => item !== null,
      )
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
  ): Promise<ResponseTransactionForReturType | null> {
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
                hargaModalRataRata: true,
                hargaPpn: true,
                hargaJual: true,
                kategori: {
                  select: {
                    nama: true,
                  },
                },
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
      startDate?: Date;
      endDate?: Date;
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

  // pilih pelanggan
  static async pilihPelanggan(params: {
    pelangganId: number;
    kasirId: number;
  }): Promise<ResponsePilihPelangganType> {
    const result = await prisma.transaction.create({
      data: {
        pelangganId: params.pelangganId,
        kasirId: params.kasirId,

        totalItem: 0,
        totalBayar: 0,
        totalDiskon: 0,

        status: TRANSACTION_STATUS_TYPE.DRAFT,
      },

      select: {
        id: true,

        status: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },
      },
    });

    return {
      ...result,

      status: result.status as TRANSACTION_STATUS_TYPE,
    };
  }

  static async updatePilihPelanggan(params: {
    transactionId: number;
    pelangganId: number;
  }): Promise<ResponsePilihPelangganType> {
    const result = await prisma.transaction.update({
      where: {
        id: params.transactionId,

        // Hanya transaksi DRAFT yang boleh
        // mengganti pelanggan.
        status: {
          in: [TRANSACTION_STATUS_TYPE.DRAFT, TRANSACTION_STATUS_TYPE.CART],
        },
      },

      data: {
        pelangganId: params.pelangganId,
      },

      select: {
        id: true,

        status: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },
      },
    });

    return {
      ...result,

      status: result.status as TRANSACTION_STATUS_TYPE,
    };
  }

  // pilih produk
  static async tambahProdukDetail(
    req: ServiceAddTransactionDetailType,
  ): Promise<ResponseTransactionDetailType | null> {
    const { detail, transactionId } = req;

    const result = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findUnique({
        where: {
          id: transactionId,
        },

        select: {
          id: true,
          status: true,
        },
      });

      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
      }

      // ==============================================
      // VALIDASI DETAIL
      // ==============================================

      const quantity = Number(detail.quantity);

      const hargaJual = Number(detail.hargaJual);

      const diskon = Number(detail.diskon ?? 0);

      if (quantity <= 0) {
        throw new AppError("Quantity harus lebih dari 0", 400);
      }

      if (hargaJual < 0) {
        throw new AppError("Harga jual tidak valid", 400);
      }

      if (diskon < 0) {
        throw new AppError("Diskon tidak valid", 400);
      }

      // ==============================================
      // CEK PRODUK
      // ==============================================

      const produk = await tx.produk.findUnique({
        where: {
          id: detail.produkId,
        },

        select: {
          id: true,
          nama: true,
          kode: true,
          hargaModalRataRata: true,
        },
      });

      if (!produk) {
        throw new AppError("Produk tidak ditemukan", 404);
      }

      // ==============================================
      // HITUNG TOTAL
      // ==============================================

      const totalHarga = hargaJual * quantity;

      const subtotal = totalHarga - diskon;

      if (subtotal < 0) {
        throw new AppError(
          "Diskon tidak boleh lebih besar dari total harga",
          400,
        );
      }

      // ==============================================
      // HPP NON-FIFO
      // ==============================================

      let hpp = 0;

      let laba = subtotal;

      const shouldCalculateHpp =
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED;

      if (shouldCalculateHpp) {
        const hargaModalRataRata = Number(produk.hargaModalRataRata);

        hpp = quantity * hargaModalRataRata;

        laba = subtotal - hpp;
      }

      // ==============================================
      // CREATE DETAIL
      // ==============================================

      const tambahProduk = await tx.transactionDetail.create({
        data: {
          transactionId,

          produkId: detail.produkId,

          hargaJual,

          namaProduk: produk.nama,

          kodeProduk: produk.kode,

          quantity,

          totalHarga,

          diskon,

          subtotal,

          hpp,

          laba,
        },

        select: {
          id: true,

          transactionId: true,

          produk: {
            select: {
              id: true,
              img: true,
              hargaModalRataRata: true,
              hargaPpn: true,
              hargaJual: true,
            },
          },

          namaProduk: true,

          kodeProduk: true,

          hargaJual: true,

          quantity: true,

          totalHarga: true,

          diskon: true,

          subtotal: true,

          hpp: true,

          laba: true,
        },
      });

      if (!tambahProduk) {
        throw new AppError("Gagal menambahkan produk", 400);
      }

      // ==============================================
      // RECALCULATE TRANSACTION
      // ==============================================

      await this.recalculateTransaction(tx, transactionId);

      return tambahProduk;
    });

    // ==============================================
    // RESPONSE
    // ==============================================

    return {
      detail: {
        id: result.id,

        diskon: Number(result.diskon),

        hargaJual: Number(result.hargaJual),

        produk: {
          ...result.produk,

          img: generateImgUrl({
            filename: result.produk.img,

            folderPath: "produk",
          }),

          hargaModalRataRata: Number(result.produk.hargaModalRataRata),

          hargaPpn: Number(result.produk.hargaPpn),

          nama: result.namaProduk,

          kode: result.kodeProduk,
        },

        quantity: Number(result.quantity),

        subtotal: Number(result.subtotal),

        totalHarga: Number(result.totalHarga),

        totalRetur: 0,

        hpp: Number(result.hpp ?? 0),

        laba: Number(result.laba ?? 0),
      },
    };
  }

  // hapus produk detail
  static async deleteProdukDetail(
    detailId: number,
  ): Promise<ResponseTransactionDetailType | null> {
    const result = await prisma.$transaction(async (tx) => {
      // ==============================================
      // CEK DETAIL
      // ==============================================

      const findDetail = await tx.transactionDetail.findUnique({
        where: {
          id: detailId,
        },

        select: {
          transactionId: true,

          id: true,

          produk: {
            select: {
              id: true,
              img: true,
              hargaModalRataRata: true,
              hargaPpn: true,
            },
          },

          namaProduk: true,

          kodeProduk: true,

          hargaJual: true,

          quantity: true,

          totalHarga: true,

          diskon: true,

          subtotal: true,

          hpp: true,

          laba: true,
        },
      });

      if (!findDetail) {
        throw new AppError("Produk tidak ditemukan", 404);
      }

      // ==============================================
      // CEK TRANSAKSI
      // ==============================================

      const transaction = await tx.transaction.findUnique({
        where: {
          id: findDetail.transactionId,
        },

        select: {
          status: true,
        },
      });

      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
      }

      // ==============================================
      // CEK RETURN APPROVED
      // ==============================================
      //
      // Return APPROVED sebelumnya sudah menambahkan
      // quantityReturn ke stok.
      //
      // Karena ReturnDetail akan dihapus bersama
      // TransactionDetail, efek stok dari return
      // tersebut harus dibatalkan terlebih dahulu.
      //
      // Contoh:
      //
      // TransactionDetail quantity = 10
      // Return APPROVED quantity   = 3
      //
      // Sebelumnya:
      // stok += 3
      //
      // Saat detail dihapus:
      // stok -= 3
      //
      // Setelah itu TransactionDetailOld dapat
      // mengembalikan stok transaksi sebesar 10.

      const approvedReturn = await tx.returnDetail.aggregate({
        where: {
          transactionDetailId: detailId,

          returnTransaction: {
            status: RETURN_STATUS.APPROVED,
          },
        },

        _sum: {
          quantityReturn: true,
        },
      });

      const totalApprovedReturn = approvedReturn._sum.quantityReturn ?? 0;

      // ==============================================
      // KEMBALIKAN EFEK STOK RETURN
      // ==============================================
      //
      // Hanya Return APPROVED yang dikurangi.
      //
      // DRAFT / PENDING / REJECTED / CANCELLED
      // tidak pernah menambah stok, sehingga tidak
      // perlu dilakukan perubahan stok.

      if (totalApprovedReturn > 0) {
        await tx.produk.update({
          where: {
            id: findDetail.produk.id,
          },

          data: {
            stok: {
              decrement: totalApprovedReturn,
            },
          },
        });
      }

      // ==============================================
      // DELETE SHADOW TRANSACTION DETAIL
      // ==============================================

      // ==============================================
      // DELETE RETURN DETAIL
      // ==============================================

      await tx.returnDetail.deleteMany({
        where: {
          transactionDetailId: detailId,
        },
      });

      // ==============================================
      // DELETE TRANSACTION DETAIL
      // ==============================================

      await tx.transactionDetail.delete({
        where: {
          id: detailId,
        },
      });

      // ==============================================
      // RECALCULATE TRANSACTION
      // ==============================================

      await this.recalculateTransaction(tx, findDetail.transactionId);

      return findDetail;
    });

    // ==============================================
    // RESPONSE
    // ==============================================

    return {
      detail: {
        ...result,

        produk: {
          ...result.produk,

          img: generateImgUrl({
            filename: result.produk.img,
            folderPath: "produk",
          }),

          hargaPpn: Number(result.produk.hargaPpn),

          hargaModalRataRata: Number(result.produk.hargaModalRataRata),

          nama: result.namaProduk,

          kode: result.kodeProduk,
        },

        quantity: Number(result.quantity),

        hargaJual: Number(result.hargaJual),

        totalHarga: Number(result.totalHarga),

        diskon: Number(result.diskon),

        subtotal: Number(result.subtotal),

        hpp: Number(result.hpp ?? 0),

        laba: Number(result.laba ?? 0),

        totalRetur: 0,
      },
    };
  }

  // hapus all produk detail
  static async deleteAllProdukDetail(transactionId: number): Promise<boolean> {
    const result = await prisma.$transaction(async (tx) => {
      // ==============================================
      // CEK TRANSACTION DETAIL
      // ==============================================

      const details = await tx.transactionDetail.findMany({
        where: {
          transactionId,
        },

        select: {
          id: true,

          produk: {
            select: {
              id: true,
            },
          },
        },
      });

      if (details.length === 0) {
        return false;
      }

      const detailIds = details.map((detail) => detail.id);

      const approvedReturns = await tx.returnDetail.findMany({
        where: {
          transactionDetailId: {
            in: detailIds,
          },

          returnTransaction: {
            status: RETURN_STATUS.APPROVED,
          },
        },

        select: {
          transactionDetailId: true,
          quantityReturn: true,
        },
      });

      // ==============================================
      // KEMBALIKAN EFEK STOK RETURN
      // ==============================================

      //
      // Dikumpulkan berdasarkan produk karena satu
      // produk bisa muncul pada beberapa TransactionDetail.
      //

      const stokToDecrement = new Map<number, number>();

      for (const returnDetail of approvedReturns) {
        const detail = details.find(
          (item) => item.id === returnDetail.transactionDetailId,
        );

        if (!detail) {
          continue;
        }

        const produkId = detail.produk.id;

        const currentQuantity = stokToDecrement.get(produkId) ?? 0;

        stokToDecrement.set(
          produkId,
          currentQuantity + Number(returnDetail.quantityReturn),
        );
      }

      // ==============================================
      // UPDATE STOK PRODUK
      // ==============================================

      for (const [produkId, quantityReturn] of stokToDecrement) {
        if (quantityReturn <= 0) {
          continue;
        }

        await tx.produk.update({
          where: {
            id: produkId,
          },

          data: {
            stok: {
              decrement: quantityReturn,
            },
          },
        });
      }

      // ==============================================
      // DELETE RETURN DETAIL
      // ==============================================

      await tx.returnDetail.deleteMany({
        where: {
          transactionDetailId: {
            in: detailIds,
          },
        },
      });

      // ==============================================
      // DELETE TRANSACTION DETAIL
      // ==============================================

      const deleted = await tx.transactionDetail.deleteMany({
        where: {
          transactionId,
        },
      });

      return deleted.count > 0;
    });

    return result;
  }

  // update produk detail
  static async updateProdukDetail(params: {
    detailId: number;
    req: RequestUpdateTransactionDetailType;
  }): Promise<ResponseTransactionDetailType | null> {
    const { qty, hargaJual, diskon } = params.req;

    const result = await prisma.$transaction(async (tx) => {
      const findDetail = await tx.transactionDetail.findUnique({
        where: {
          id: params.detailId,
        },
        select: {
          transactionId: true,
          transaction: {
            select: {
              completedAt: true,
            },
          },
          id: true,
          produk: {
            select: {
              id: true,
              img: true,
              hargaPpn: true,
              hargaModalRataRata: true,
            },
          },
          namaProduk: true,
          kodeProduk: true,
          hargaJual: true,
          quantity: true,
          totalHarga: true,
          diskon: true,
          subtotal: true,
          hpp: true,
          laba: true,
        },
      });

      if (!findDetail) {
        throw new AppError("Produk tidak ditemukan", 404);
      }

      const transaction = await tx.transaction.findUnique({
        where: {
          id: findDetail.transactionId,
        },
        select: {
          status: true,
        },
      });

      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
      }

      /*
       * Gunakan nilai lama jika field tidak dikirim.
       */

      const newQuantity =
        qty !== undefined ? Number(qty) : Number(findDetail.quantity);

      const newHargaJual =
        hargaJual !== undefined
          ? Number(hargaJual)
          : Number(findDetail.hargaJual);

      const newDiskon =
        diskon !== undefined ? Number(diskon) : Number(findDetail.diskon);

      if (newQuantity <= 0) {
        throw new AppError("Quantity harus lebih dari 0", 400);
      }

      if (newHargaJual < 0) {
        throw new AppError("Harga jual tidak valid", 400);
      }

      if (newDiskon < 0) {
        throw new AppError("Diskon tidak boleh kurang dari 0", 400);
      }

      /*
       * Hitung ulang harga.
       */

      const newTotalHarga = newHargaJual * newQuantity;

      const newSubtotal = newTotalHarga - newDiskon;

      if (newSubtotal < 0) {
        throw new AppError(
          "Diskon tidak boleh lebih besar dari total harga",
          400,
        );
      }

      /*
       * HPP = harga modal rata-rata × quantity
       *
       * hpp pada transactionDetail disimpan sebagai
       * total modal untuk detail tersebut.
       */

      const hargaModalRataRata = Number(findDetail.produk.hargaModalRataRata);

      const newHpp = hargaModalRataRata * newQuantity;

      /*
       * Laba = subtotal - HPP
       */

      const newLaba = newSubtotal - newHpp;

      const updateDetail = await tx.transactionDetail.update({
        where: {
          id: findDetail.id,
        },
        data: {
          quantity: newQuantity,
          hargaJual: newHargaJual,
          diskon: newDiskon,
          totalHarga: newTotalHarga,
          subtotal: newSubtotal,

          // update HPP
          hpp: newHpp,

          // update laba
          laba: newLaba,
        },
        select: {
          transactionId: true,
          id: true,
          produk: {
            select: {
              id: true,
              img: true,
              hargaModalRataRata: true,
              hargaPpn: true,
            },
          },
          namaProduk: true,
          kodeProduk: true,
          hargaJual: true,
          quantity: true,
          totalHarga: true,
          diskon: true,
          subtotal: true,
          hpp: true,
          laba: true,

          transaction: {
            select: {
              totalBayar: true,
              transactionPayments: {
                where: {
                  jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
                },
                take: 1,
                select: {
                  id: true,
                },
              },
            },
          },
        },
      });

      /*
       * Setelah detail berubah,
       * hitung ulang seluruh transaksi.
       */

      await this.recalculateTransaction(tx, updateDetail.transactionId);

      return updateDetail;
    });

    return {
      detail: {
        ...result,
        produk: {
          img: generateImgUrl({
            filename: result.produk.img,
            folderPath: "produk",
          }),
          hargaModalRataRata: Number(result.produk.hargaModalRataRata),
          nama: result.namaProduk,
          kode: result.kodeProduk,
          hargaPpn: Number(result.produk.hargaPpn),
          id: result.produk.id,
        },
        quantity: Number(result.quantity),
        hargaJual: Number(result.hargaJual),
        totalHarga: Number(result.totalHarga),
        diskon: Number(result.diskon),
        subtotal: Number(result.subtotal),
        hpp: Number(result.hpp ?? 0),
        laba: Number(result.laba ?? 0),
        totalRetur: 0,
      },
    };
  }

  // find transaksi draft
  static async findTransaksiDraftOrBooking(
    status?: TRANSACTION_STATUS_TYPE,
  ): Promise<ResponseTransaksiDraftType | null> {
    const result = await prisma.transaction.findFirst({
      where: {
        status: status ?? {
          in: [TRANSACTION_STATUS_TYPE.DRAFT, TRANSACTION_STATUS_TYPE.BOOKING],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        nomorTransaksi: true,
        completedAt: true,
        metodePembayaran: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },

        details: {
          orderBy: {
            createdAt: "asc",
          },
          select: {
            id: true,

            produk: {
              select: {
                id: true,
                img: true,
                stok: true,

                // Harga master produk.
                // Digunakan sebagai referensi harga sebenarnya.
                hargaJual: true,

                hargaModalRataRata: true,
                hargaPpn: true,
              },
            },

            namaProduk: true,
            kodeProduk: true,

            // Harga yang benar-benar digunakan pada transaksi.
            hargaJual: true,

            quantity: true,
            totalHarga: true,
            diskon: true,
            subtotal: true,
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
        totalDiskon: true,

        tempo: {
          select: {
            id: true,
            transactionId: true,
            totalTagihan: true,
            periode: true,
            jumlahCicilan: true,
            uangMuka: true,
            status: true,
            createdAt: true,

            installments: {
              select: {
                id: true,
                cicilanKe: true,
                jatuhTempo: true,
                nominal: true,
                status: true,
                tanggalLunas: true,
              },
            },
          },
        },

        transactionPayments: {
          select: {
            id: true,
            nominal: true,
            dibayar: true,
            kembalian: true,
            metodePembayaran: true,
          },
        },

        createdAt: true,
        updatedAt: true,
        status: true,
        ongkir: true,
      },
    });

    if (!result) {
      return null;
    }

    /*
     * ============================================================
     * HARGA JUAL TERAKHIR CUSTOMER
     * ============================================================
     *
     * hargaJualTerakhir:
     * - bukan harga master Produk
     * - bukan harga transaksi draft
     * - merupakan harga yang terakhir digunakan untuk produk
     *   tersebut pada transaksi customer yang sudah COMPLETED.
     */

    const produkIds = result.details.map((item) => item.produk.id);

    const pelangganIdDraft = result.pelanggan?.id;

    const lastHargaJual =
      pelangganIdDraft && produkIds.length > 0
        ? await prisma.transactionDetail.findMany({
            where: {
              produkId: {
                in: produkIds,
              },

              transaction: {
                pelangganId: pelangganIdDraft,
                status: TRANSACTION_STATUS_TYPE.COMPLETED,
              },
            },

            orderBy: {
              transaction: {
                completedAt: "desc",
              },
            },

            select: {
              produkId: true,
              hargaJual: true,

              transaction: {
                select: {
                  completedAt: true,
                },
              },
            },
          })
        : [];

    /*
     * Karena query diurutkan berdasarkan completedAt DESC,
     * data pertama untuk setiap produk adalah harga transaksi
     * terakhir customer tersebut.
     */
    const hargaJualTerakhirMap = new Map<number, number>();

    for (const item of lastHargaJual) {
      if (!hargaJualTerakhirMap.has(item.produkId)) {
        hargaJualTerakhirMap.set(item.produkId, Number(item.hargaJual));
      }
    }

    /*
     * ============================================================
     * RESPONSE DETAILS
     * ============================================================
     */

    const responseDetails = result.details.map((item) => ({
      id: item.id,

      produk: {
        ...item.produk,

        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),

        hargaModalRataRata: Number(item.produk.hargaModalRataRata),

        hargaPpn: Number(item.produk.hargaPpn),

        nama: item.namaProduk,
        kode: item.kodeProduk,
      },

      /*
       * ==========================================================
       * HARGA MASTER / REFERENSI
       * ==========================================================
       *
       * Ini berasal dari Produk.hargaJual.
       *
       * Tujuannya sebagai referensi harga sebenarnya/master
       * ketika user ingin mengubah harga transaksi.
       *
       * TIDAK digunakan sebagai harga transaksi.
       */
      hargaJualOld: Number(item.produk.hargaJual),

      namaProduk: item.namaProduk,
      kodeProduk: item.kodeProduk,

      quantity: Number(item.quantity),

      /*
       * ==========================================================
       * HARGA TRANSAKSI
       * ==========================================================
       *
       * Ini adalah harga aktual yang tersimpan pada
       * TransactionDetail.
       *
       * Misalnya:
       *
       * Produk.hargaJual       = 50.000
       * TransactionDetail      = 45.000
       *
       * maka hargaJualOld = 50.000
       * dan hargaJual        = 45.000
       */
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),

      /*
       * ==========================================================
       * HARGA TRANSAKSI TERAKHIR CUSTOMER
       * ==========================================================
       *
       * Diambil dari transaksi customer terakhir yang COMPLETED.
       */
      hargaJualTerakhir: hargaJualTerakhirMap.get(item.produk.id) ?? 0,

      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),

      totalRetur: 0,

      stokTersisa: Number(item.produk.stok),
    }));

    /*
     * ============================================================
     * RESPONSE PELANGGAN
     * ============================================================
     */

    const responsePelanggan = result.pelanggan
      ? {
          id: result.pelanggan.id,
          nama: result.pelanggan.nama,
          noWa: result.pelanggan.noWa,
          isActive: result.pelanggan.isActive,
        }
      : null;

    /*
     * ============================================================
     * RESPONSE TEMPO
     * ============================================================
     */

    let responseTempo: Omit<ResponseTempoWithInstallmentType, "diskon"> | null =
      null;

    if (result.tempo) {
      let totalTagihanLunas = 0;
      let totalTagihanBelumLunas = 0;
      let sisaCicilanBelumSelesai = 0;

      const installments: ResponseTempoInstallmentType[] = [];

      for (const installment of result.tempo.installments) {
        const nominal = Number(installment.nominal);

        if (installment.status !== INSTALLMENT_STATUS_TYPE.PAID) {
          sisaCicilanBelumSelesai++;
          totalTagihanBelumLunas += nominal;
        } else {
          totalTagihanLunas += nominal;
        }

        installments.push({
          id: installment.id,
          cicilanKe: installment.cicilanKe,
          jatuhTempo: installment.jatuhTempo,
          nominal,
          status: installment.status as INSTALLMENT_STATUS_TYPE,
          tanggalLunas: installment.tanggalLunas,
          diBayar: 0,
        });
      }

      responseTempo = {
        transactionId: result.id,
        nomorTransaksi: result.nomorTransaksi,
        tanggalTransaksi: result.tempo.createdAt,

        pelanggan: result.pelanggan
          ? {
              id: result.pelanggan.id,
              nama: result.pelanggan.nama,
              noWa: result.pelanggan.noWa,
              isActive: result.pelanggan.isActive,
            }
          : {
              id: 0,
              nama: "",
              noWa: "",
              isActive: false,
            },

        periode: result.tempo.periode,
        jumlahCicilan: result.tempo.jumlahCicilan,

        uangMuka:
          result.tempo.uangMuka !== null ? Number(result.tempo.uangMuka) : null,

        statusTempo: result.tempo.status as TEMPO_STATUS_TYPE,

        sisaCicilanBelumSelesai,

        totalTagihan: Number(result.tempo.totalTagihan),

        totalTagihanLunas,

        sisaTagihan: totalTagihanBelumLunas,

        installments,

        paymentTransactions: result.transactionPayments.map((payment) => ({
          diBayar: Number(payment.dibayar),
          kembalian: Number(payment.kembalian),
          metodePembayaran: payment.metodePembayaran as PAYMENT_METHOD_TYPE,
          nominal: Number(payment.nominal),
        })),
      };
    }

    /*
     * ============================================================
     * FINAL RESPONSE
     * ============================================================
     */

    return {
      id: result.id,
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,

      pelanggan: responsePelanggan,

      details: responseDetails,

      kasir: {
        id: result.kasir.id,
        nama: result.kasir.nama,
        username: result.kasir.username,
      },

      totalItem: Number(result.totalItem),
      totalBayar: Number(result.totalBayar),
      totalDiskon: Number(result.totalDiskon),

      tempo: responseTempo,

      status: result.status as TRANSACTION_STATUS_TYPE,

      ongkir: Number(result.ongkir) !== null ? Number(result.ongkir) : 0,
    };
  }

  // find transaksi draft crat by id
  static async findTransaksiDraftCartById(params: {
    id: number;
  }): Promise<ResponseTransaksiDraftType | null> {
    const result = await prisma.transaction.findFirst({
      where: {
        id: params.id,
        status: TRANSACTION_STATUS_TYPE.CART,
      },

      orderBy: {
        createdAt: "desc",
      },

      select: {
        id: true,
        nomorTransaksi: true,
        completedAt: true,
        metodePembayaran: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },

        details: {
          orderBy: {
            createdAt: "desc",
          },

          select: {
            id: true,

            produk: {
              select: {
                id: true,
                img: true,
                stok: true,

                // Harga master produk.
                // Hanya sebagai referensi.
                hargaJual: true,

                hargaModalRataRata: true,
                hargaPpn: true,
              },
            },

            namaProduk: true,
            kodeProduk: true,

            // Harga aktual transaksi.
            hargaJual: true,

            quantity: true,
            totalHarga: true,
            diskon: true,
            subtotal: true,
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
        totalDiskon: true,

        // ==============================
        // TEMPO
        // ==============================

        tempo: {
          select: {
            id: true,
            transactionId: true,
            totalTagihan: true,
            periode: true,
            jumlahCicilan: true,
            uangMuka: true,
            status: true,
            createdAt: true,

            installments: {
              select: {
                id: true,
                cicilanKe: true,
                jatuhTempo: true,
                nominal: true,
                status: true,
                tanggalLunas: true,
              },
            },
          },
        },

        // ==============================
        // PAYMENT TRANSACTION
        // ==============================

        transactionPayments: {
          select: {
            id: true,
            nominal: true,
            dibayar: true,
            kembalian: true,
            metodePembayaran: true,
          },
        },

        createdAt: true,
        updatedAt: true,
        status: true,

        ongkir: true,
      },
    });

    if (!result) {
      return null;
    }

    /*
     * ============================================================
     * HARGA JUAL TERAKHIR CUSTOMER
     * ============================================================
     *
     * hargaJualTerakhir:
     * - bukan harga master Produk
     * - bukan harga transaksi CART
     * - merupakan harga terakhir yang digunakan customer
     *   pada transaksi COMPLETED.
     */

    const produkIds = result.details.map((item) => item.produk.id);

    const pelangganIdCart = result.pelanggan?.id;

    const lastHargaJual =
      pelangganIdCart && produkIds.length > 0
        ? await prisma.transactionDetail.findMany({
            where: {
              produkId: {
                in: produkIds,
              },

              transaction: {
                pelangganId: pelangganIdCart,
                status: TRANSACTION_STATUS_TYPE.COMPLETED,
              },
            },

            orderBy: {
              transaction: {
                completedAt: "desc",
              },
            },

            select: {
              produkId: true,
              hargaJual: true,

              transaction: {
                select: {
                  completedAt: true,
                },
              },
            },
          })
        : [];

    /*
     * ============================================================
     * MAP HARGA JUAL TERAKHIR
     * ============================================================
     */

    const hargaJualTerakhirMap = new Map<number, number>();

    for (const item of lastHargaJual) {
      if (!hargaJualTerakhirMap.has(item.produkId)) {
        hargaJualTerakhirMap.set(item.produkId, Number(item.hargaJual));
      }
    }

    /*
     * ============================================================
     * RESPONSE DETAILS
     * ============================================================
     */

    const responseDetails = result.details.map((item) => ({
      id: item.id,

      produk: {
        ...item.produk,

        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),

        stok: Number(item.produk.stok),

        /*
         * Harga master Produk.
         * Digunakan sebagai harga referensi.
         */

        hargaModalRataRata: Number(item.produk.hargaModalRataRata),

        hargaPpn: Number(item.produk.hargaPpn),

        nama: item.namaProduk,

        kode: item.kodeProduk,
      },

      hargaJualOld: Number(item.produk.hargaJual),

      namaProduk: item.namaProduk,

      kodeProduk: item.kodeProduk,

      quantity: Number(item.quantity),

      /*
       * Harga aktual yang digunakan dalam transaksi.
       *
       * Jangan menggunakan Produk.hargaJual di sini.
       */
      harga: Number(item.hargaJual),

      hargaJual: Number(item.hargaJual),

      /*
       * Harga transaksi terakhir customer
       * pada transaksi COMPLETED.
       */
      hargaJualTerakhir: hargaJualTerakhirMap.get(item.produk.id) ?? 0,

      totalHarga: Number(item.totalHarga),

      diskon: Number(item.diskon),

      subtotal: Number(item.subtotal),

      totalRetur: 0,

      stokTersisa: Number(item.produk.stok),
    }));

    /*
     * ============================================================
     * RESPONSE PELANGGAN
     * ============================================================
     */

    const pelanggan = result.pelanggan
      ? {
          id: result.pelanggan.id,
          nama: result.pelanggan.nama,
          noWa: result.pelanggan.noWa,
        }
      : null;

    /*
     * ============================================================
     * RESPONSE TEMPO
     * ============================================================
     */

    let responseTempo: Omit<ResponseTempoWithInstallmentType, "diskon"> | null =
      null;

    if (result.tempo) {
      let totalTagihanLunas = 0;
      let totalTagihanBelumLunas = 0;
      let sisaCicilanBelumSelesai = 0;

      const installments: ResponseTempoInstallmentType[] = [];

      for (const installment of result.tempo.installments) {
        const nominal = Number(installment.nominal);

        // ==============================================
        // STATUS CICILAN
        // ==============================================

        if (installment.status !== INSTALLMENT_STATUS_TYPE.PAID) {
          sisaCicilanBelumSelesai++;

          totalTagihanBelumLunas += nominal;
        } else {
          totalTagihanLunas += nominal;
        }

        // ==============================================
        // RESPONSE CICILAN
        // ==============================================

        installments.push({
          id: installment.id,

          cicilanKe: installment.cicilanKe,

          jatuhTempo: installment.jatuhTempo,

          nominal,

          status: installment.status as INSTALLMENT_STATUS_TYPE,

          tanggalLunas: installment.tanggalLunas,

          diBayar: 0,
        });
      }

      // ==================================================
      // RESPONSE TEMPO
      // ==================================================

      responseTempo = {
        transactionId: result.id,

        nomorTransaksi: result.nomorTransaksi,

        tanggalTransaksi: result.tempo.createdAt,

        pelanggan: result.pelanggan
          ? {
              id: result.pelanggan.id,

              nama: result.pelanggan.nama,

              noWa: result.pelanggan.noWa,

              isActive: result.pelanggan.isActive,
            }
          : {
              id: 0,

              nama: "",

              noWa: "",

              isActive: false,
            },

        periode: result.tempo.periode,

        jumlahCicilan: result.tempo.jumlahCicilan,

        uangMuka:
          result.tempo.uangMuka !== null ? Number(result.tempo.uangMuka) : null,

        statusTempo: result.tempo.status as TEMPO_STATUS_TYPE,

        sisaCicilanBelumSelesai,

        totalTagihan: Number(result.tempo.totalTagihan),

        totalTagihanLunas,

        sisaTagihan: totalTagihanBelumLunas,

        installments,

        paymentTransactions: result.transactionPayments.map((item) => ({
          diBayar: Number(item.dibayar),

          kembalian: Number(item.kembalian),

          metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

          nominal: Number(item.nominal),
        })),
      };
    }

    /*
     * ============================================================
     * RESPONSE FINAL
     * ============================================================
     */

    return {
      id: result.id,

      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,

      pelanggan: pelanggan,

      details: responseDetails,

      kasir: result.kasir,

      totalItem: Number(result.totalItem),

      totalBayar: Number(result.totalBayar),

      totalDiskon: Number(result.totalDiskon),

      tempo: responseTempo,

      status: result.status as TRANSACTION_STATUS_TYPE,

      ongkir: result.ongkir !== null ? Number(result.ongkir) : 0,
    };
  }

  // find transaksi complate by id
  static async findTransaksiComplateById(params: {
    id: number;
  }): Promise<ResponseTransaksiDraftType | null> {
    const result = await prisma.transaction.findFirst({
      where: {
        id: params.id,
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
      },

      orderBy: {
        createdAt: "desc",
      },

      select: {
        id: true,
        nomorTransaksi: true,
        completedAt: true,
        metodePembayaran: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
          },
        },

        details: {
          orderBy: {
            createdAt: "desc",
          },

          select: {
            id: true,

            produk: {
              select: {
                id: true,
                img: true,
                stok: true,
                hargaJual: true,
                hargaModalRataRata: true,
                hargaPpn: true,
              },
            },

            namaProduk: true,
            kodeProduk: true,
            quantity: true,
            hargaJual: true,
            totalHarga: true,
            diskon: true,
            subtotal: true,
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
        totalDiskon: true,

        // ==============================
        // TEMPO
        // ==============================

        tempo: {
          select: {
            id: true,
            transactionId: true,
            totalTagihan: true,
            periode: true,
            jumlahCicilan: true,
            uangMuka: true,
            status: true,
            createdAt: true,

            installments: {
              select: {
                id: true,
                cicilanKe: true,
                jatuhTempo: true,
                nominal: true,
                status: true,
                tanggalLunas: true,
              },
            },
          },
        },

        // ==============================
        // PAYMENT TRANSACTION
        // ==============================

        transactionPayments: {
          select: {
            id: true,
            nominal: true,
            dibayar: true,
            kembalian: true,
            metodePembayaran: true,
          },
        },

        createdAt: true,
        updatedAt: true,
        status: true,
        ongkir: true,
      },
    });

    if (!result) {
      return null;
    }

    // ==================================================
    // HARGA JUAL TERAKHIR BERDASARKAN PELANGGAN
    // ==================================================

    const produkIds = result.details.map((item) => item.produk.id);

    const pelangganId = result.pelanggan?.id;

    const lastHargaJual =
      pelangganId && produkIds.length > 0
        ? await prisma.transactionDetail.findMany({
            where: {
              produkId: {
                in: produkIds,
              },

              transaction: {
                pelangganId,

                status: TRANSACTION_STATUS_TYPE.COMPLETED,
              },
            },

            orderBy: {
              transaction: {
                completedAt: "desc",
              },
            },

            select: {
              produkId: true,
              hargaJual: true,

              transaction: {
                select: {
                  completedAt: true,
                },
              },
            },
          })
        : [];

    // ==================================================
    // MAP HARGA JUAL TERAKHIR
    // ==================================================

    const hargaJualTerakhirMap = new Map<number, number>();

    for (const item of lastHargaJual) {
      if (!hargaJualTerakhirMap.has(item.produkId)) {
        hargaJualTerakhirMap.set(item.produkId, Number(item.hargaJual));
      }
    }

    // ==================================================
    // RESPONSE DETAILS
    // ==================================================

    const responseDetails = result.details.map((item) => ({
      id: item.id,

      produk: {
        ...item.produk,

        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),

        hargaModalRataRata: Number(item.produk.hargaModalRataRata),

        hargaPpn: Number(item.produk.hargaPpn),

        nama: item.namaProduk,

        kode: item.kodeProduk,
      },

      namaProduk: item.namaProduk,

      kodeProduk: item.kodeProduk,

      quantity: Number(item.quantity),

      // Harga transaksi saat ini
      harga: Number(item.hargaJual),

      hargaJual: Number(item.hargaJual),

      // Harga master produk
      hargaJualOld: Number(item.produk.hargaJual),

      // Harga transaksi terakhir customer
      hargaJualTerakhir: hargaJualTerakhirMap.get(item.produk.id) ?? 0,

      totalHarga: Number(item.totalHarga),

      diskon: Number(item.diskon),

      subtotal: Number(item.subtotal),

      totalRetur: 0,

      stokTersisa: Number(item.produk.stok),
    }));

    // ==================================================
    // PELANGGAN
    // ==================================================

    const pelanggan = result.pelanggan
      ? {
          id: result.pelanggan.id,
          nama: result.pelanggan.nama,
          noWa: result.pelanggan.noWa,
        }
      : null;

    // ==================================================
    // TEMPO
    // ==================================================

    let responseTempo: Omit<ResponseTempoWithInstallmentType, "diskon"> | null =
      null;

    if (result.tempo) {
      let totalTagihanLunas = 0;

      let totalTagihanBelumLunas = 0;

      let sisaCicilanBelumSelesai = 0;

      const installments: ResponseTempoInstallmentType[] = [];

      for (const installment of result.tempo.installments) {
        const nominal = Number(installment.nominal);

        // ==============================================
        // STATUS CICILAN
        // ==============================================

        if (installment.status !== INSTALLMENT_STATUS_TYPE.PAID) {
          sisaCicilanBelumSelesai++;

          totalTagihanBelumLunas += nominal;
        } else {
          totalTagihanLunas += nominal;
        }

        // ==============================================
        // RESPONSE CICILAN
        // ==============================================

        installments.push({
          id: installment.id,

          cicilanKe: installment.cicilanKe,

          jatuhTempo: installment.jatuhTempo,

          nominal,

          status: installment.status as INSTALLMENT_STATUS_TYPE,

          tanggalLunas: installment.tanggalLunas,

          diBayar: 0,
        });
      }

      // ==================================================
      // RESPONSE TEMPO
      // ==================================================

      responseTempo = {
        transactionId: result.id,

        nomorTransaksi: result.nomorTransaksi,

        tanggalTransaksi: result.tempo.createdAt,

        pelanggan: result.pelanggan
          ? {
              id: result.pelanggan.id,

              nama: result.pelanggan.nama,

              noWa: result.pelanggan.noWa,

              isActive: result.pelanggan.isActive,
            }
          : {
              id: 0,

              nama: "",

              noWa: "",

              isActive: false,
            },

        periode: result.tempo.periode,

        jumlahCicilan: result.tempo.jumlahCicilan,

        uangMuka:
          result.tempo.uangMuka !== null ? Number(result.tempo.uangMuka) : null,

        statusTempo: result.tempo.status as TEMPO_STATUS_TYPE,

        sisaCicilanBelumSelesai,

        totalTagihan: Number(result.tempo.totalTagihan),

        totalTagihanLunas,

        sisaTagihan: totalTagihanBelumLunas,

        installments,

        paymentTransactions: result.transactionPayments.map((item) => ({
          diBayar: Number(item.dibayar),

          kembalian: Number(item.kembalian),

          metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

          nominal: Number(item.nominal),
        })),
      };
    }

    // ==================================================
    // RESPONSE FINAL
    // ==================================================

    return {
      id: result.id,

      ongkir: result.ongkir !== null ? Number(result.ongkir) : 0,

      status: result.status as TRANSACTION_STATUS_TYPE,

      totalBayar: Number(result.totalBayar),

      totalDiskon: Number(result.totalDiskon),

      totalItem: result.totalItem,

      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,

      details: responseDetails,

      pelanggan,

      kasir: result.kasir,

      tempo: responseTempo,
    };
  }

  // update metode pembayaran
  static async updateMetodePembayaran(params: {
    transactionId: number;
    metodePembayaran: PAYMENT_METHOD_TYPE;
  }): Promise<{
    transactionId: number;
    metodePembayaran: PAYMENT_METHOD_TYPE;
  }> {
    const result = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findUnique({
        where: {
          id: params.transactionId,
        },

        select: {
          id: true,
          status: true,
          metodePembayaran: true,
          completedAt: true,
          transactionPayments: {
            where: {
              jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
            },
            orderBy: {
              updatedAt: "desc",
            },
            select: {
              id: true,
            },
          },
        },
      });

      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
      }

      // ==================================================
      // VALIDASI STATUS TRANSAKSI
      // ==================================================

      if (
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED &&
        transaction.completedAt &&
        isMoreThanDays(transaction.completedAt, 3)
      ) {
        throw new AppError(
          "Metode pembayaran tidak dapat diubah karena transaksi sudah lebih dari 3 hari sejak selesai",
          400,
        );
      }

      // ==================================================
      // JIKA BERPINDAH DARI TEMPO
      // ==================================================
      //
      // Hapus data tempo beserta pembayaran DP tempo
      // yang sebelumnya tercatat pada TransactionPayment.
      //
      // Urutan penghapusan dilakukan sebelum update metode
      // pembayaran agar seluruh data tetap konsisten.
      //

      if (
        transaction.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO &&
        params.metodePembayaran !== PAYMENT_METHOD_TYPE.TEMPO
      ) {
        // ----------------------------------------------
        // HAPUS TRANSACTION PAYMENT TEMPO DP
        // ----------------------------------------------

        await tx.transactionPayment.deleteMany({
          where: {
            transactionId: params.transactionId,
            jenis: TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP,
          },
        });

        // ----------------------------------------------
        // HAPUS DATA TEMPO
        // ----------------------------------------------

        await tx.tempo.deleteMany({
          where: {
            transactionId: params.transactionId,
          },
        });
      }

      // ==================================================
      // UPDATE METODE PEMBAYARAN
      // ==================================================

      const result = await tx.transaction.update({
        where: {
          id: params.transactionId,
        },

        data: {
          metodePembayaran: params.metodePembayaran,
        },

        select: {
          id: true,
          metodePembayaran: true,
        },
      });

      // check statatus completed  update transaction payment
      if (
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED &&
        transaction.transactionPayments[0].id
      ) {
        await tx.transactionPayment.update({
          where: {
            id: transaction.transactionPayments[0].id,
            jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
          },
          data: {
            metodePembayaran: params.metodePembayaran,
          },
        });
      }

      return result;
    });

    return {
      transactionId: result.id,
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
    };
  }

  // update ongkir
  static async updateOngkir(params: {
    transactionId: number;
    ongkir: number;
  }): Promise<{
    transactionId: number;
    ongkir: number;
  }> {
    const result = await prisma.$transaction(async (tx) => {
      // ==================================================
      // 1. AMBIL TRANSAKSI + TEMPO
      // ==================================================

      const transaction = await tx.transaction.findUnique({
        where: {
          id: params.transactionId,
        },

        select: {
          id: true,
          totalBayar: true,
          ongkir: true,
          totalDiBayar: true,
          status: true,

          tempo: {
            select: {
              id: true,
              totalTagihan: true,
              uangMuka: true,
              jumlahCicilan: true,
              status: true,

              installments: {
                orderBy: {
                  cicilanKe: "asc",
                },

                select: {
                  id: true,
                  cicilanKe: true,
                  nominal: true,
                  status: true,
                  jatuhTempo: true,

                  tempoPayments: {
                    select: {
                      id: true,
                      nominal: true,
                    },
                  },
                },
              },
            },
          },

          // transaction payments
          transactionPayments: {
            where: {
              jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
            },
            orderBy: {
              updatedAt: "desc",
            },
            select: {
              id: true,
            },
          },
        },
      });

      // ==================================================
      // 2. VALIDASI TRANSAKSI
      // ==================================================

      if (!transaction) {
        throw new Error("Transaksi tidak ditemukan");
      }

      // ==================================================
      // 3. UPDATE ONGKIR
      // ==================================================

      const incrementTotalBayar =
        Number(transaction.totalBayar) - Number(transaction.ongkir);
      const finalTotalBayar = incrementTotalBayar + Number(params.ongkir);

      const updatedTransaction = await tx.transaction.update({
        where: {
          id: params.transactionId,
        },

        data: {
          ongkir: params.ongkir,
          totalBayar:
            Number(transaction.ongkir) > 0 && params.ongkir <= 0
              ? Number(transaction.totalBayar) - Number(transaction.ongkir)
              : finalTotalBayar,
        },

        select: {
          id: true,
          ongkir: true,
          totalBayar: true,
        },
      });

      // chekc status complated update nominal transaction payment
      if (
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED &&
        transaction.transactionPayments[0].id
      ) {
        await tx.transactionPayment.update({
          where: {
            id: transaction.transactionPayments[0].id,
            jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
          },
          data: {
            nominal: Number(updatedTransaction.totalBayar),
          },
        });
      }

      // ==================================================
      // 4. JIKA TIDAK ADA TEMPO
      // ==================================================

      if (!transaction.tempo) {
        return {
          id: updatedTransaction.id,
          ongkir: updatedTransaction.ongkir,
        };
      }

      const tempo = transaction.tempo;

      // ==================================================
      // 5. HITUNG TOTAL TAGIHAN BARU
      // ==================================================

      const totalBayar = Number(updatedTransaction.totalBayar);

      const ongkir = Number(updatedTransaction.ongkir);

      const totalTagihan =
        totalBayar +
        ongkir -
        Number(tempo.uangMuka ?? 0) -
        Number(transaction.totalDiBayar);

      // ==================================================
      // 6. UANG MUKA TETAP
      // ==================================================

      const uangMuka = Number(tempo.uangMuka ?? 0);

      // ==================================================
      // 7. HITUNG TOTAL PAYMENT CICILAN YANG SUDAH ADA
      // ==================================================

      let totalPaymentCicilan = 0;

      for (const installment of tempo.installments) {
        for (const payment of installment.tempoPayments) {
          totalPaymentCicilan += Number(payment.nominal);
        }
      }

      // ==================================================
      // 8. HITUNG SISA TAGIHAN SETELAH DP
      // ==================================================

      const totalCicilan = Math.max(totalTagihan - uangMuka, 0);

      // ==================================================
      // 9. HITUNG SISA YANG BELUM DIBAYAR
      // ==================================================

      const sisaBelumDibayar = Math.max(totalCicilan - totalPaymentCicilan, 0);

      // ==================================================
      // 10. UPDATE TOTAL TAGIHAN TEMPO
      // ==================================================

      await tx.tempo.update({
        where: {
          id: tempo.id,
        },

        data: {
          totalTagihan: totalTagihan + ongkir - uangMuka,
        },
      });

      // ==================================================
      // 11. HITUNG INSTALLMENT
      // ==================================================

      const installments = tempo.installments;

      const installmentBelumLunas = installments.filter(
        (installment) => installment.status !== INSTALLMENT_STATUS_TYPE.PAID,
      );

      if (installmentBelumLunas.length > 0) {
        const jumlahCicilan = installmentBelumLunas.length;

        const nominalDasar = Math.floor(sisaBelumDibayar / jumlahCicilan);

        let sisaPembagian = sisaBelumDibayar;

        for (let index = 0; index < installmentBelumLunas.length; index++) {
          const installment = installmentBelumLunas[index];

          let nominal: number;

          // Cicilan terakhir mengambil sisa pembagian
          if (index === installmentBelumLunas.length - 1) {
            nominal = sisaPembagian;
          } else {
            nominal = nominalDasar;

            sisaPembagian -= nominal;
          }

          await tx.tempoInstallment.update({
            where: {
              id: installment.id,
            },

            data: {
              nominal,
            },
          });
        }
      }

      // ==================================================
      // 12. RETURN
      // ==================================================

      return {
        id: updatedTransaction.id,
        ongkir: updatedTransaction.ongkir,
      };
    });

    // ==================================================
    // RESPONSE
    // ==================================================

    return {
      transactionId: result.id,
      ongkir: Number(result.ongkir),
    };
  }

  // update pembayaran
  static async updatePembayaran(
    params: RequestUpdateTransactionPaymentType & {
      transactionId: number;
    },
  ): Promise<{ nominal: number }> {
    const { transactionId, nominal, ongkir } = params;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Cari transaksi
      const findTransaction = await tx.transaction.findUnique({
        where: {
          id: transactionId,
        },
        select: {
          totalBayar: true,
          transactionPayments: {
            where: {
              jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
            },
            orderBy: {
              updatedAt: "desc",
            },
            take: 1,
            select: {
              id: true,
            },
          },
        },
      });

      if (!findTransaction) {
        throw new AppError("Transaction not found");
      }

      const latestPayment = findTransaction.transactionPayments[0];

      if (!latestPayment) {
        throw new AppError("Data pembayaran aktif tidak ditemukan");
      }

      // 2. Update transaksi
      const updatedTransaction = await tx.transaction.update({
        where: {
          id: transactionId,
        },
        data: {
          totalDiBayar: nominal,
          ongkir,
        },
        select: {
          totalDiBayar: true,
        },
      });

      // 3. Update pembayaran terbaru
      await tx.transactionPayment.update({
        where: {
          id: latestPayment.id,
        },
        data: {
          nominal: Number(findTransaction.totalBayar),
          dibayar: nominal,
          kembalian: nominal - Number(findTransaction.totalBayar),
        },
      });

      // 4. Hapus snapshot pembayaran lama jika ada
      await tx.transactionPaymentOld.deleteMany({
        where: {
          transactionId,
        },
      });

      return {
        nominal: Number(updatedTransaction.totalDiBayar),
      };
    });

    return result;
  }

  // get complated
  static async getComplated(params: {
    id: number;
  }): Promise<{ completedAt: Date | null }> {
    const { id } = params;
    const result = await prisma.transaction.findUnique({
      where: {
        id,
      },
      select: {
        completedAt: true,
      },
    });

    if (!result) {
      throw new AppError("Transaction not found");
    }

    return result;
  }

  // batalkan transaction

  static async cancelTransaction(params: { id: number }): Promise<{
    id: number;
    status: TRANSACTION_STATUS_TYPE;
  }> {
    const { id } = params;

    const result = await prisma.$transaction(async (tx) => {
      // ==============================================
      // CEK TRANSAKSI
      // ==============================================

      const transaction = await tx.transaction.findUnique({
        where: {
          id,
        },

        select: {
          id: true,
          status: true,
          completedAt: true,

          details: {
            select: {
              id: true,
              produkId: true,
              quantity: true,
            },
          },
        },
      });

      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
      }

      // ==============================================
      // CEK STATUS
      // ==============================================

      if (transaction.status === TRANSACTION_STATUS_TYPE.CANCELLED) {
        throw new AppError("Transaksi sudah dibatalkan", 400);
      }

      if (
        transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED &&
        transaction.completedAt &&
        isMoreThanDays(transaction.completedAt, 3)
      ) {
        throw new AppError(
          "Transaksi sudah lebih dari 3 hari dan tidak dapat dibatalkan",
          400,
        );
      }

      // ==============================================
      // KEMBALIKAN STOK
      // ==============================================
      //
      // Hanya COMPLETED yang sebelumnya mengurangi stok.
      //
      // BOOKING / CART / DRAFT
      // tidak perlu mengembalikan stok.
      //

      if (transaction.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        const detailIds = transaction.details.map((detail) => detail.id);

        // ==============================================
        // AMBIL TOTAL QTY RETURN APPROVED
        // ==============================================

        const approvedReturns =
          detailIds.length > 0
            ? await tx.returnDetail.findMany({
                where: {
                  transactionDetailId: {
                    in: detailIds,
                  },

                  returnTransaction: {
                    status: RETURN_STATUS.APPROVED,
                  },
                },

                select: {
                  transactionDetailId: true,
                  quantityReturn: true,
                },
              })
            : [];

        // ==============================================
        // GROUP QTY RETURN PER DETAIL
        // ==============================================

        const returnMap = new Map<number, number>();

        for (const item of approvedReturns) {
          const current = returnMap.get(item.transactionDetailId) ?? 0;

          returnMap.set(
            item.transactionDetailId,
            current + Number(item.quantityReturn),
          );
        }

        // ==============================================
        // HITUNG STOK YANG HARUS DIKEMBALIKAN
        // ==============================================
        //
        // quantity transaksi - quantity return
        //
        // Contoh:
        //
        // quantity      = 10
        // quantityReturn = 3
        //
        // stok dikembalikan = 7
        //

        const stockMap = new Map<number, number>();

        for (const detail of transaction.details) {
          const quantity = Number(detail.quantity);

          const quantityReturn = returnMap.get(detail.id) ?? 0;

          const quantityToRestore = quantity - quantityReturn;

          if (quantityToRestore <= 0) {
            continue;
          }

          const current = stockMap.get(detail.produkId) ?? 0;

          stockMap.set(detail.produkId, current + quantityToRestore);
        }

        // ==============================================
        // UPDATE STOK PRODUK
        // ==============================================

        for (const [produkId, quantity] of stockMap) {
          await tx.produk.update({
            where: {
              id: produkId,
            },

            data: {
              stok: {
                increment: quantity,
              },
            },
          });
        }
      }

      // ==============================================
      // UPDATE STATUS TRANSAKSI
      // ==============================================

      const update = await tx.transaction.update({
        where: {
          id: transaction.id,
        },

        data: {
          status: TRANSACTION_STATUS_TYPE.CANCELLED,
        },

        select: {
          id: true,
          status: true,
        },
      });

      return update;
    });

    return {
      id: result.id,
      status: result.status as TRANSACTION_STATUS_TYPE,
    };
  }

  static async cancelUpdatePembayaran(params: {
    transactionId: number;
  }): Promise<{ success: boolean }> {
    const { transactionId } = params;

    return await prisma.$transaction(async (tx) => {
      // 1. Cari snapshot pembayaran lama
      const oldPayment = await tx.transactionPaymentOld.findUnique({
        where: {
          transactionId,
        },
      });

      if (!oldPayment) {
        throw new AppError("Data pembayaran lama tidak ditemukan");
      }

      // 2. Cari transaksi dan pembayaran PELUNASAN terbaru
      const findTransaction = await tx.transaction.findUnique({
        where: {
          id: transactionId,
        },
        select: {
          id: true,
          transactionPayments: {
            where: {
              jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
            },
            orderBy: [
              {
                updatedAt: "desc",
              },
              {
                id: "desc",
              },
            ],
            take: 1,
            select: {
              id: true,
            },
          },
        },
      });

      if (!findTransaction) {
        throw new AppError("Transaction not found");
      }

      const latestPayment = findTransaction.transactionPayments[0];

      if (!latestPayment) {
        throw new AppError("Data pembayaran aktif tidak ditemukan");
      }

      // 3. Tentukan metode pembayaran lama
      // TransactionPayment.metodePembayaran wajib diisi.
      if (!oldPayment.metodePembayaran) {
        throw new AppError("Metode pembayaran lama tidak ditemukan");
      }

      // 4. Pulihkan data transaksi
      await tx.transaction.update({
        where: {
          id: transactionId,
        },
        data: {
          ongkir: oldPayment.ongkir,
          totalDiskon: oldPayment.totalDiskon,
          totalBayar: oldPayment.totalBayar,
          totalDiBayar: oldPayment.totalDiBayar,
          metodePembayaran: oldPayment.metodePembayaran,
        },
      });

      // 5. Pulihkan pembayaran PELUNASAN terbaru
      await tx.transactionPayment.update({
        where: {
          id: latestPayment.id,
        },
        data: {
          nominal: oldPayment.totalBayar,
          dibayar: oldPayment.totalDiBayar,
          kembalian: oldPayment.totalDiBayar.minus(oldPayment.totalBayar),
          metodePembayaran: oldPayment.metodePembayaran,
        },
      });

      // 6. Hapus snapshot setelah seluruh data berhasil dipulihkan
      await tx.transactionPaymentOld.delete({
        where: {
          id: oldPayment.id,
        },
      });

      return {
        success: true,
      };
    });
  }

  static async updateUangMukaBooking(
    req: ServiceUpdateUangMukaBookingType,
  ): Promise<ResponseUpdateUangMukaBookingType | null> {
    const { transactionId, uangMuka, metodePembayaran } = req;

    const result = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findUnique({
        where: {
          id: transactionId,
        },
        select: {
          id: true,
          totalBayar: true,
          status: true,
        },
      });

      if (!transaction) {
        throw new AppError("Transaction not found");
      }

      if (transaction.status !== TRANSACTION_STATUS_TYPE.BOOKING) {
        throw new AppError("Transaction status must be BOOKING");
      }

      // get transaction payment
      const transactionPayment = await tx.transactionPayment.findFirst({
        where: {
          transactionId: transactionId,
        },
      });

      if (!transactionPayment) {
        throw new AppError("Transaction payment not found");
      }

      const sisaPembayaran: number = Number(transaction.totalBayar) - uangMuka;

      // update uang muka transaction payment
      await tx.transactionPayment.update({
        where: {
          id: transactionPayment.id,
        },
        data: {
          dibayar: uangMuka,
          kembalian: sisaPembayaran,
          metodePembayaran,
          jenis:
            sisaPembayaran > 0
              ? TRANSACTION_PAYMENT_STATUS_TYPE.BOOKING_DP
              : TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
        },
      });

      // update uang muka transaction
      const update = await tx.transaction.update({
        where: {
          id: transaction.id,
        },
        data: {
          totalDiBayar: uangMuka,
          metodePembayaran,
        },
        select: {
          id: true,
          totalDiBayar: true,
        },
      });

      return {
        id: update.id,
        uangMuka: Number(update.totalDiBayar),
        kembalian: sisaPembayaran,
      };
    });

    return result;
  }
}

export const getTransactionStatistics = async (
  where: Prisma.TransactionWhereInput,
) => {
  return prisma.transaction.findMany({
    where: {
      ...where,

      status: {
        in: [
          TRANSACTION_STATUS_TYPE.COMPLETED,
          TRANSACTION_STATUS_TYPE.BOOKING,
        ],
      },
    },

    select: statistikTransactionSelect,
  });
};
