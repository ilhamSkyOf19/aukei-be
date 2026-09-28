import { endOfDay, startOfDay } from "date-fns";

import {
  CreateShadowTransactionType,
  ResponseCreateShadowTransactionType,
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

export class ShadowTransactionServices {
  static async create(
    params: CreateShadowTransactionType,
  ): Promise<ResponseCreateShadowTransactionType> {
    const { shadowFeatureId, startDate, endDate } = params;

    return await prisma.$transaction(async (tx) => {
      // =========================================================
      // GET SHADOW FEATURE
      // =========================================================

      const shadowFeature = await tx.shadowFeature.findUnique({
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

      // =========================================================
      // SHADOW PERCENTAGE
      // =========================================================

      const shadowPercentage = Number(shadowFeature.nilai);

      if (
        Number.isNaN(shadowPercentage) ||
        shadowPercentage < 0 ||
        shadowPercentage > 100
      ) {
        throw new AppError(
          "Nilai shadow percentage harus berada di antara 0 sampai 100",
        );
      }

      // Contoh:
      // shadow 20%
      // laba yang dipertahankan = 80%

      const profitFactor = (100 - shadowPercentage) / 100;

      // =========================================================
      // DATE RANGE
      // =========================================================

      const startDateTime = startOfDay(new Date(startDate));

      const endDateTime = endOfDay(new Date(endDate));

      // =========================================================
      // GET COMPLETED TRANSACTIONS
      //
      // SEKARANG:
      // - NON-TEMPO tetap diproses seperti sebelumnya
      // - TEMPO ikut diproses
      //
      // TEMPO akan memiliki:
      // transaction
      //   -> tempo
      //      -> installments
      //         -> tempoPayments
      // =========================================================

      const transactions = await tx.transaction.findMany({
        where: {
          status: "COMPLETED",

          completedAt: {
            gte: startDateTime,
            lte: endDateTime,
          },
        },

        include: {
          details: true,

          transactionPayments: true,

          tempo: {
            include: {
              installments: {
                include: {
                  tempoPayments: true,
                },

                orderBy: {
                  cicilanKe: "asc",
                },
              },
            },
          },
        },

        orderBy: {
          completedAt: "asc",
        },
      });

      // =========================================================
      // TOTAL TRANSACTION
      // =========================================================

      const totalTransaction = transactions.length;

      if (transactions.length === 0) {
        return {
          shadowFeatureId,
          startDate: startDateTime,
          endDate: endDateTime,
          totalTransaction: 0,
          totalCreated: 0,
          totalSkipped: 0,
          transactions: [],
        };
      }

      // =========================================================
      // GET TRANSACTION IDS
      // =========================================================

      const transactionIds = transactions.map((transaction) => transaction.id);

      // =========================================================
      // CEK SHADOW YANG SUDAH ADA
      //
      // Jika transaction + feature sudah pernah dibuat,
      // jangan dibuat ulang.
      // =========================================================

      const existingShadows = await tx.shadowTransaction.findMany({
        where: {
          shadowFeatureId,

          transactionId: {
            in: transactionIds,
          },
        },

        select: {
          transactionId: true,
        },
      });

      const existingShadowIds = new Set(
        existingShadows.map((shadow) => shadow.transactionId),
      );

      // =========================================================
      // FILTER TRANSACTION YANG BELUM MEMILIKI SHADOW
      // =========================================================

      const transactionsToCreate = transactions.filter(
        (transaction) => !existingShadowIds.has(transaction.id),
      );

      const totalSkipped = transactions.length - transactionsToCreate.length;

      // =========================================================
      // RESPONSE
      // =========================================================

      const shadowResponses: ShadowTransactionResponseType[] = [];

      // =========================================================
      // PROCESS TRANSACTION
      // =========================================================

      for (const transaction of transactionsToCreate) {
        // =======================================================
        // ORIGINAL TRANSACTION VALUE
        // =======================================================

        const originalTotalDiskon = Number(transaction.totalDiskon);

        const originalTotalBayar = Number(transaction.totalBayar);

        const originalTotalDiBayar = Number(transaction.totalDiBayar);

        // =======================================================
        // ONGKIR
        //
        // Ongkir:
        // - bukan omzet produk
        // - tidak terkena shadow
        // - tetap masuk total bayar
        // =======================================================

        const ongkir = Number(transaction.ongkir ?? 0);

        // =======================================================
        // CREATE SHADOW TRANSACTION
        // =======================================================

        const shadowTransaction = await tx.shadowTransaction.create({
          data: {
            shadowFeatureId,

            transactionId: transaction.id,

            originalTotalDiskon,

            originalTotalBayar,

            originalTotalDiBayar,

            // Akan dihitung setelah detail selesai
            shadowTotalDiskon: 0,

            shadowTotalBayar: 0,

            shadowTotalDiBayar: 0,
          },
        });

        // =======================================================
        // SHADOW DETAILS
        // =======================================================

        const shadowDetails: ShadowTransactionDetailResponseType[] = [];

        for (const detail of transaction.details) {
          // =====================================================
          // ORIGINAL DATA
          // =====================================================

          const originalHargaJual = Number(detail.hargaJual);

          const originalTotalHarga = Number(detail.totalHarga);

          const originalDiskon = Number(detail.diskon);

          const originalSubtotal = Number(detail.subtotal);

          // =====================================================
          // HPP
          // =====================================================

          const hpp = detail.hpp !== null ? Number(detail.hpp) : null;

          if (hpp === null) {
            throw new AppError(
              `HPP tidak ditemukan untuk transaction detail ID ${detail.id}`,
            );
          }

          // =====================================================
          // ORIGINAL LABA
          //
          // Gunakan detail.laba karena nilai tersebut
          // sudah merupakan laba sebenarnya dari transaksi.
          //
          // Jangan menggunakan:
          //
          // originalSubtotal - hpp
          // =====================================================

          const originalLaba =
            detail.laba !== null ? Number(detail.laba) : null;

          if (originalLaba === null) {
            throw new AppError(
              `Laba tidak ditemukan untuk transaction detail ID ${detail.id}`,
            );
          }

          // =====================================================
          // SHADOW LABA
          //
          // Contoh:
          //
          // laba asli = 500.000
          // shadow = 20%
          //
          // 500.000 × 80%
          // = 400.000
          // =====================================================

          const shadowLaba = Math.max(originalLaba * profitFactor, 0);

          // =====================================================
          // SHADOW SUBTOTAL
          //
          // HPP tidak berubah.
          //
          // Shadow subtotal =
          // HPP + shadow laba
          // =====================================================

          const shadowSubtotal = hpp + shadowLaba;

          // =====================================================
          // SHADOW DISKON
          //
          // Diskon asli tetap dipertahankan.
          // =====================================================

          const shadowDiskon = originalDiskon;

          // =====================================================
          // SHADOW TOTAL HARGA
          // =====================================================

          const shadowTotalHarga = shadowSubtotal + shadowDiskon;

          // =====================================================
          // SHADOW HARGA JUAL
          // =====================================================

          const shadowHargaJual =
            detail.quantity > 0
              ? shadowTotalHarga / detail.quantity
              : shadowTotalHarga;

          // =====================================================
          // SHADOW LABA FINAL
          // =====================================================

          const shadowLabaFinal = shadowSubtotal - hpp;

          // =====================================================
          // CREATE SHADOW DETAIL
          // =====================================================

          const shadowDetail = await tx.shadowTransactionDetail.create({
            data: {
              shadowTransactionId: shadowTransaction.id,

              transactionDetailId: detail.id,

              produkId: detail.produkId,

              quantity: detail.quantity,

              // ORIGINAL
              originalHargaJual,

              originalTotalHarga,

              originalDiskon,

              originalSubtotal,

              // SHADOW
              shadowHargaJual,

              shadowTotalHarga,

              shadowDiskon,

              shadowSubtotal,

              // HPP
              hpp,

              // LABA SHADOW
              shadowLaba: shadowLabaFinal,
            },
          });

          // =====================================================
          // PUSH RESPONSE
          // =====================================================

          shadowDetails.push({
            id: shadowDetail.id,

            transactionDetailId: shadowDetail.transactionDetailId,

            produkId: shadowDetail.produkId,

            quantity: shadowDetail.quantity,

            originalHargaJual,

            originalTotalHarga,

            originalDiskon,

            originalSubtotal,

            shadowHargaJual,

            shadowTotalHarga,

            shadowDiskon,

            shadowSubtotal,

            hpp,

            shadowLaba: shadowLabaFinal,
          });
        }

        // =======================================================
        // TOTAL PRODUK SHADOW
        //
        // INI ADALAH OMZET PRODUK SHADOW
        //
        // Ongkir tidak masuk.
        // =======================================================

        const shadowTotalProduk = shadowDetails.reduce(
          (total, detail) => total + detail.shadowSubtotal,
          0,
        );

        // =======================================================
        // SHADOW TOTAL BAYAR
        //
        // shadow omzet produk + ongkir
        // =======================================================

        const shadowTotalBayar = shadowTotalProduk + ongkir;

        // =======================================================
        // SHADOW TOTAL DISKON
        // =======================================================

        const shadowTotalDiskon = shadowDetails.reduce(
          (total, detail) => total + detail.shadowDiskon,
          0,
        );

        // =======================================================
        // PAYMENT FACTOR
        //
        // Faktor ini menjadi dasar manipulasi:
        //
        // - total dibayar
        // - transaction payment
        // - Tempo
        // - DP Tempo
        // - installment
        // - Tempo payment
        // =======================================================

        const paymentFactor =
          originalTotalBayar > 0 ? shadowTotalBayar / originalTotalBayar : 0;

        // =======================================================
        // SHADOW TOTAL DIBAYAR
        // =======================================================

        const shadowTotalDiBayar = originalTotalDiBayar * paymentFactor;

        // =======================================================
        // UPDATE SHADOW TRANSACTION
        // =======================================================

        const updatedShadowTransaction = await tx.shadowTransaction.update({
          where: {
            id: shadowTransaction.id,
          },

          data: {
            shadowTotalDiskon,

            shadowTotalBayar,

            shadowTotalDiBayar,
          },
        });

        // =======================================================
        // SHADOW TRANSACTION PAYMENTS
        // =======================================================

        const shadowPayments: ShadowTransactionPaymentResponseType[] = [];

        for (const payment of transaction.transactionPayments) {
          // =====================================================
          // ORIGINAL PAYMENT
          // =====================================================

          const originalDibayar = Number(payment.dibayar);

          const originalKembalian = Number(payment.kembalian);

          const originalNominal = Number(payment.nominal);

          // =====================================================
          // SHADOW PAYMENT
          //
          // Tetap menggunakan paymentFactor
          // seperti service sebelumnya.
          // =====================================================

          const shadowDibayar = originalDibayar * paymentFactor;

          const shadowNominal = originalNominal * paymentFactor;

          const shadowKembalian = originalKembalian * paymentFactor;

          // =====================================================
          // CREATE SHADOW PAYMENT
          // =====================================================

          const shadowPayment = await tx.shadowTransactionPayment.create({
            data: {
              shadowTransactionId: shadowTransaction.id,

              transactionPaymentId: payment.id,

              jenis: payment.jenis,

              metodePembayaran: payment.metodePembayaran,

              // ORIGINAL
              originalDibayar,

              originalKembalian,

              originalNominal,

              // SHADOW
              shadowDibayar,

              shadowKembalian,

              shadowNominal,
            },
          });

          // =====================================================
          // PUSH RESPONSE
          // =====================================================

          shadowPayments.push({
            id: shadowPayment.id,

            transactionPaymentId: shadowPayment.transactionPaymentId,

            jenis: shadowPayment.jenis,

            metodePembayaran: shadowPayment.metodePembayaran,

            originalDibayar,

            originalKembalian,

            originalNominal,

            shadowDibayar,

            shadowKembalian,

            shadowNominal,
          });
        }

        // =======================================================
        // SHADOW TEMPO
        //
        // Hanya dibuat jika transaksi memiliki Tempo.
        // =======================================================

        let shadowTempo: ShadowTempoResponseType | null = null;

        if (transaction.tempo) {
          const tempo = transaction.tempo;

          // =====================================================
          // ORIGINAL TEMPO
          // =====================================================

          const originalTotalTagihan = Number(tempo.totalTagihan);

          const originalUangMuka = Number(tempo.uangMuka);

          // =====================================================
          // SHADOW TEMPO
          //
          // Menggunakan paymentFactor yang sama dengan
          // manipulasi pembayaran transaksi.
          //
          // Dengan demikian:
          //
          // originalTotalTagihan
          //          ↓
          // shadowTotalTagihan
          //
          // originalUangMuka
          //          ↓
          // shadowUangMuka
          // =====================================================

          const shadowTotalTagihan = originalTotalTagihan * paymentFactor;

          const shadowUangMuka = originalUangMuka * paymentFactor;

          // =====================================================
          // CREATE SHADOW TEMPO
          // =====================================================

          const createdShadowTempo = await tx.shadowTempo.create({
            data: {
              shadowTransactionId: shadowTransaction.id,

              tempoId: tempo.id,

              originalTotalTagihan,

              originalUangMuka,

              shadowTotalTagihan,

              shadowUangMuka,

              periode: tempo.periode,

              jumlahCicilan: tempo.jumlahCicilan,

              status: tempo.status,
            },
          });

          // =====================================================
          // SHADOW INSTALLMENTS
          // =====================================================

          const shadowInstallments: ShadowTempoInstallmentResponseType[] = [];

          for (const installment of tempo.installments) {
            // ===================================================
            // ORIGINAL INSTALLMENT
            // ===================================================

            const originalNominal = Number(installment.nominal);

            // ===================================================
            // SHADOW INSTALLMENT
            //
            // Mengikuti paymentFactor yang sama.
            // ===================================================

            const shadowNominal = originalNominal * paymentFactor;

            // ===================================================
            // CREATE SHADOW INSTALLMENT
            // ===================================================

            const createdShadowInstallment =
              await tx.shadowTempoInstallment.create({
                data: {
                  shadowTempoId: createdShadowTempo.id,

                  tempoInstallmentId: installment.id,

                  cicilanKe: installment.cicilanKe,

                  jatuhTempo: installment.jatuhTempo,

                  originalNominal,

                  shadowNominal,

                  status: installment.status,

                  tanggalLunas: installment.tanggalLunas,
                },
              });

            // ===================================================
            // SHADOW TEMPO PAYMENTS
            // ===================================================

            const shadowTempoPayments: ShadowTempoPaymentResponseType[] = [];

            for (const payment of installment.tempoPayments) {
              // =================================================
              // ORIGINAL PAYMENT
              // =================================================

              const originalPaymentNominal = Number(payment.nominal);

              // =================================================
              // SHADOW PAYMENT
              //
              // Satu installment dapat memiliki banyak payment.
              //
              // Setiap payment mempertahankan identitas aslinya,
              // tetapi nominal mengikuti paymentFactor.
              // =================================================

              const shadowPaymentNominal =
                originalPaymentNominal * paymentFactor;

              // =================================================
              // CREATE SHADOW TEMPO PAYMENT
              // =================================================

              const createdShadowTempoPayment =
                await tx.shadowTempoPayment.create({
                  data: {
                    shadowTempoInstallmentId: createdShadowInstallment.id,

                    tempoPaymentId: payment.id,

                    originalNominal: originalPaymentNominal,

                    shadowNominal: shadowPaymentNominal,

                    metodePembayaran: payment.metodePembayaran,

                    tanggalBayar: payment.tanggalBayar,

                    keterangan: payment.keterangan,
                  },
                });

              // ===============================================
              // PUSH RESPONSE
              // ===============================================

              shadowTempoPayments.push({
                id: createdShadowTempoPayment.id,

                tempoPaymentId: createdShadowTempoPayment.tempoPaymentId,

                originalNominal: originalPaymentNominal,

                shadowNominal: shadowPaymentNominal,

                metodePembayaran: createdShadowTempoPayment.metodePembayaran,

                tanggalBayar: createdShadowTempoPayment.tanggalBayar,

                keterangan: createdShadowTempoPayment.keterangan,
              });
            }

            // ===================================================
            // PUSH INSTALLMENT RESPONSE
            // ===================================================

            shadowInstallments.push({
              id: createdShadowInstallment.id,

              tempoInstallmentId: createdShadowInstallment.tempoInstallmentId,

              cicilanKe: createdShadowInstallment.cicilanKe,

              jatuhTempo: createdShadowInstallment.jatuhTempo,

              originalNominal,

              shadowNominal,

              status: createdShadowInstallment.status,

              tanggalLunas: createdShadowInstallment.tanggalLunas,

              payments: shadowTempoPayments,
            });
          }

          // =====================================================
          // PUSH TEMPO RESPONSE
          // =====================================================

          shadowTempo = {
            id: createdShadowTempo.id,

            tempoId: createdShadowTempo.tempoId,

            originalTotalTagihan,

            originalUangMuka,

            shadowTotalTagihan,

            shadowUangMuka,

            periode: createdShadowTempo.periode,

            jumlahCicilan: createdShadowTempo.jumlahCicilan,

            status: createdShadowTempo.status,

            installments: shadowInstallments,
          };
        }

        // =======================================================
        // PUSH TRANSACTION RESPONSE
        // =======================================================

        shadowResponses.push({
          id: updatedShadowTransaction.id,

          transactionId: updatedShadowTransaction.transactionId,

          shadowFeatureId: updatedShadowTransaction.shadowFeatureId,

          originalTotalDiskon,

          originalTotalBayar,

          originalTotalDiBayar,

          shadowTotalDiskon,

          shadowTotalBayar,

          shadowTotalDiBayar,

          ongkir,

          details: shadowDetails,

          payments: shadowPayments,

          tempo: shadowTempo,
        });
      }

      // =========================================================
      // FINAL RESPONSE
      // =========================================================

      return {
        shadowFeatureId,

        startDate: startDateTime,

        endDate: endDateTime,

        totalTransaction,

        totalCreated: transactionsToCreate.length,

        totalSkipped,

        transactions: shadowResponses,
      };
    });
  }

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
    // CONDITIONAL
    // =====================================================

    const andConditions: Prisma.ShadowTransactionWhereInput[] = [];

    // =====================================================
    // SHADOW FEATURE
    // =====================================================

    andConditions.push({
      shadowFeatureId,
    });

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
      const completedDate = {
        ...(startDate && {
          gte: startDate,
        }),

        ...(endDate && {
          lte: endDate,
        }),
      };

      andConditions.push({
        transaction: {
          completedAt: completedDate,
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
    // GET SHADOW TRANSACTIONS CURRENT PAGE
    // =====================================================

    const shadowTransactions = await prisma.shadowTransaction.findMany({
      where: conditional,

      select: {
        id: true,

        shadowFeatureId: true,

        transactionId: true,

        originalTotalDiskon: true,
        originalTotalBayar: true,
        originalTotalDiBayar: true,

        shadowTotalDiskon: true,
        shadowTotalBayar: true,
        shadowTotalDiBayar: true,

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

            metodePembayaran: true,
            status: true,
            ongkir: true,
          },
        },

        details: {
          select: {
            id: true,
            produkId: true,
            quantity: true,

            hpp: true,
            shadowLaba: true,
            shadowSubtotal: true,
          },
        },

        payments: {
          select: {
            id: true,
            shadowNominal: true,
          },
        },
      },

      orderBy: {
        transaction: {
          sortDate: sort ? (sort as SORT_ORDER) : "desc",
        },
      },

      take: limit,

      skip: (currentPage - 1) * limit,
    });

    // =====================================================
    // GET ALL SHADOW TRANSACTIONS FOR STATISTICS
    //
    // Statistik berdasarkan seluruh data hasil filter.
    // =====================================================

    const statisticShadowTransactions = await prisma.shadowTransaction.findMany(
      {
        where: conditional,

        select: {
          id: true,

          shadowTotalBayar: true,
          shadowTotalDiBayar: true,

          transaction: {
            select: {
              id: true,
              status: true,
              ongkir: true,
              completedAt: true,
            },
          },

          details: {
            select: {
              id: true,
              produkId: true,
              quantity: true,
              hpp: true,
              shadowLaba: true,
              shadowSubtotal: true,
            },
          },

          payments: {
            select: {
              shadowNominal: true,
            },
          },
        },
      },
    );

    // =====================================================
    // STATISTIK
    // =====================================================

    let totalTransaksi = 0;
    let totalProdukTerjual = 0;
    let totalItemTerjual = 0;

    let totalOmzet = 0;
    let totalModal = 0;
    let totalLaba = 0;
    let totalKasMasuk = 0;

    let totalOngkir = 0;

    // =====================================================
    // PRODUK IDS
    // =====================================================

    const produkIds = new Set<number>();

    // =====================================================
    // SINGLE PASS
    // =====================================================

    for (const shadowTransaction of statisticShadowTransactions) {
      // ---------------------------------------------------
      // HANYA COMPLETED
      // ---------------------------------------------------

      if (
        shadowTransaction.transaction.status !==
        TRANSACTION_STATUS_TYPE.COMPLETED
      ) {
        continue;
      }

      // ===================================================
      // TOTAL TRANSAKSI
      // ===================================================

      totalTransaksi++;

      // ===================================================
      // SHADOW TOTAL BAYAR
      // ===================================================

      const shadowTotalBayar = Number(shadowTransaction.shadowTotalBayar);

      // ===================================================
      // ONGKIR
      //
      // Ongkir bukan omzet.
      // ShadowTotalBayar masih mencakup ongkir.
      // ===================================================

      const ongkir = Number(shadowTransaction.transaction.ongkir ?? 0);

      totalOngkir += ongkir;

      // ===================================================
      // SHADOW OMZET
      //
      // shadowTotalBayar
      // - ongkir
      // ===================================================

      const shadowOmzet = Math.max(shadowTotalBayar - ongkir, 0);

      totalOmzet += shadowOmzet;

      // ===================================================
      // DETAIL PRODUK
      // ===================================================

      for (const detail of shadowTransaction.details) {
        // -------------------------------------------------
        // QUANTITY
        // -------------------------------------------------

        const quantity = detail.quantity;

        if (quantity <= 0) {
          continue;
        }

        // -------------------------------------------------
        // TOTAL ITEM
        // -------------------------------------------------

        totalItemTerjual += quantity;

        // -------------------------------------------------
        // PRODUK TERJUAL
        // -------------------------------------------------

        produkIds.add(detail.produkId);

        // -------------------------------------------------
        // HPP / MODAL
        // -------------------------------------------------

        const hpp = Number(detail.hpp ?? 0);

        totalModal += hpp;

        // -------------------------------------------------
        // LABA SHADOW
        //
        // Menggunakan nilai shadowLaba yang sudah
        // dihitung ketika ShadowTransaction dibuat.
        // -------------------------------------------------

        const shadowLaba = Number(detail.shadowLaba ?? 0);

        totalLaba += shadowLaba;
      }

      // ===================================================
      // KAS MASUK
      //
      // Menggunakan shadowNominal dari shadow payment.
      // ===================================================

      for (const payment of shadowTransaction.payments) {
        const shadowNominal = Number(payment.shadowNominal);

        totalKasMasuk += shadowNominal;
      }
    }

    // =====================================================
    // TOTAL PRODUK TERJUAL
    // =====================================================

    totalProdukTerjual = produkIds.size;

    // =====================================================
    // TOTAL PIUTANG
    //
    // Shadow create hanya mengambil transaksi:
    // - COMPLETED
    // - non-tempo
    //
    // sehingga shadow transaction saat ini tidak memiliki
    // piutang.
    // =====================================================

    const totalPiutang = 0;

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

        totalBayar: Number(item.shadowTotalBayar),

        totalItem: item.details.reduce(
          (total, detail) => total + detail.quantity,
          0,
        ),

        status: item.transaction.status as TRANSACTION_STATUS_TYPE,

        completedAt: item.transaction.completedAt,
      })),

      meta: {
        totalData,

        totalPage,

        currentPage,

        limit,
      },

      statistik: {
        totalTransaksi,

        totalProdukTerjual,

        totalItemTerjual,

        totalOmzet,

        totalModal,

        totalLaba,

        totalKasMasuk,

        totalPiutang,

        totalOngkir,
      },
    };
  }

  // find by transaction id
  static async findShadowTransactionByTransactionId(params: {
    transactionId: number;
    shadowId: number;
  }): Promise<ResponseTransactionType | null> {
    // =====================================================
    // GET SHADOW TRANSACTION
    // =====================================================

    const result = await prisma.shadowTransaction.findUnique({
      where: {
        shadowFeatureId_transactionId: {
          shadowFeatureId: params.shadowId,
          transactionId: params.transactionId,
        },
      },

      select: {
        // ===================================================
        // SHADOW TOTAL
        // ===================================================

        shadowTotalDiskon: true,
        shadowTotalBayar: true,
        shadowTotalDiBayar: true,

        // ===================================================
        // ORIGINAL TRANSACTION
        //
        // Data transaksi yang tidak disimpan pada shadow
        // tetap diambil dari transaksi asli.
        // ===================================================

        transaction: {
          select: {
            id: true,
            nomorTransaksi: true,

            pelangganId: true,
            kasirId: true,

            totalItem: true,

            metodePembayaran: true,
            status: true,

            tanggalBooking: true,
            completedAt: true,

            createdAt: true,
            updatedAt: true,

            ongkir: true,

            // =================================================
            // PELANGGAN
            // =================================================

            pelanggan: {
              select: {
                id: true,
                nama: true,
                noWa: true,
                isActive: true,
              },
            },

            // =================================================
            // KASIR
            // =================================================

            kasir: {
              select: {
                id: true,
                nama: true,
                username: true,
                isActive: true,
              },
            },
          },
        },

        // ===================================================
        // SHADOW DETAILS
        // ===================================================

        details: {
          orderBy: {
            createdAt: "desc",
          },

          select: {
            id: true,

            produkId: true,

            quantity: true,

            // =================================================
            // TRANSACTION DETAIL ASLI
            //
            // Digunakan untuk:
            // - nama produk
            // - kode produk
            // - informasi produk
            // - retur
            // =================================================

            transactionDetail: {
              select: {
                namaProduk: true,

                kodeProduk: true,

                produk: {
                  select: {
                    id: true,
                    img: true,
                    hargaModalRataRata: true,
                    hargaPpn: true,
                  },
                },

                // =================================================
                // RETURN
                // =================================================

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

            // =================================================
            // SHADOW VALUE
            // =================================================

            shadowHargaJual: true,
            shadowTotalHarga: true,
            shadowDiskon: true,
            shadowSubtotal: true,

            // =================================================
            // HPP
            // =================================================

            hpp: true,

            // =================================================
            // SHADOW LABA
            // =================================================

            shadowLaba: true,
          },
        },

        // ===================================================
        // SHADOW PAYMENTS
        // ===================================================

        payments: {
          orderBy: {
            createdAt: "asc",
          },

          select: {
            id: true,

            jenis: true,

            metodePembayaran: true,

            shadowDibayar: true,
            shadowKembalian: true,
            shadowNominal: true,

            createdAt: true,

            // =================================================
            // DATA PAYMENT ASLI
            //
            // Hanya mengambil field yang tidak tersedia
            // pada ShadowTransactionPayment.
            // =================================================

            transactionPayment: {
              select: {
                keterangan: true,

                kasir: {
                  select: {
                    id: true,
                    nama: true,
                  },
                },
              },
            },
          },
        },

        // ===================================================
        // SHADOW TEMPO
        // ===================================================

        tempo: {
          select: {
            id: true,

            periode: true,

            jumlahCicilan: true,

            status: true,

            // =================================================
            // SHADOW TOTAL TEMPO
            // =================================================

            shadowTotalTagihan: true,

            shadowUangMuka: true,

            // =================================================
            // SHADOW INSTALLMENTS
            // =================================================

            installments: {
              orderBy: {
                cicilanKe: "asc",
              },

              select: {
                id: true,

                cicilanKe: true,

                jatuhTempo: true,

                shadowNominal: true,

                status: true,
              },
            },
          },
        },
      },
    });

    // =====================================================
    // NOT FOUND
    // =====================================================

    if (!result) {
      return null;
    }

    // =====================================================
    // ORIGINAL TRANSACTION
    // =====================================================

    const transaction = result.transaction;

    // =====================================================
    // PELANGGAN
    // =====================================================

    const pelanggan = {
      id: transaction.pelanggan.id,

      nama: transaction.pelanggan.nama,

      noWa: transaction.pelanggan.noWa,

      isActive: transaction.pelanggan.isActive,
    };

    // =====================================================
    // SHADOW TEMPO
    // =====================================================

    const responseTempo: ResponseFieldTempo | null = result.tempo
      ? {
          id: result.tempo.id,

          periode: result.tempo.periode,

          // =================================================
          // SHADOW TOTAL TAGIHAN
          // =================================================

          totalTagihan: Number(result.tempo.shadowTotalTagihan),

          // =================================================
          // SHADOW UANG MUKA
          // =================================================

          uangMuka: Number(result.tempo.shadowUangMuka),

          jumlahCicilan: result.tempo.jumlahCicilan,

          status: result.tempo.status as TEMPO_STATUS_TYPE,

          // =================================================
          // SHADOW INSTALLMENTS
          // =================================================

          installments: result.tempo.installments.map((item) => ({
            id: item.id,

            cicilanKe: item.cicilanKe,

            jatuhTempo: item.jatuhTempo,

            nominal: Number(item.shadowNominal),

            status: item.status as INSTALLMENT_STATUS_TYPE,
          })),
        }
      : null;

    // =====================================================
    // RESPONSE DETAILS
    // =====================================================

    const responseDetails = result.details.map((item) => {
      // ===================================================
      // TOTAL RETUR
      // ===================================================

      const totalRetur = item.transactionDetail.returnDetails.reduce(
        (prev, curr) => prev + curr.quantityReturn,
        0,
      );

      // ===================================================
      // PRODUK
      // ===================================================

      const produk = item.transactionDetail.produk;

      // ===================================================
      // RESPONSE DETAIL
      //
      // Struktur dibuat mengikuti hasil
      // mapTransactionDetails().
      //
      // Tetapi nilai finansial menggunakan shadow.
      // ===================================================

      return {
        id: item.id,

        produkId: item.produkId,

        // =================================================
        // PRODUK
        // =================================================

        produk: {
          ...produk,

          img: generateImgUrl({
            filename: produk.img,
            folderPath: "produk",
          }),

          hargaModalRataRata: Number(produk.hargaModalRataRata),

          nama: item.transactionDetail.namaProduk,

          hargaPpn: Number(produk.hargaPpn),

          kode: item.transactionDetail.kodeProduk,
        },

        // =================================================
        // DATA DETAIL
        // =================================================

        namaProduk: item.transactionDetail.namaProduk,

        kodeProduk: item.transactionDetail.kodeProduk,

        quantity: Number(item.quantity),

        // =================================================
        // SHADOW HARGA
        // =================================================

        harga: Number(item.shadowHargaJual),

        hargaJual: Number(item.shadowHargaJual),

        totalHarga: Number(item.shadowTotalHarga),

        diskon: Number(item.shadowDiskon),

        subtotal: Number(item.shadowSubtotal),

        // =================================================
        // HPP
        //
        // HPP tetap menggunakan nilai asli.
        // =================================================

        hpp: item.hpp !== null ? Number(item.hpp) : null,

        // =================================================
        // LABA
        //
        // Menggunakan laba shadow.
        // =================================================

        laba: item.shadowLaba !== null ? Number(item.shadowLaba) : null,

        // =================================================
        // RETUR
        // =================================================

        totalRetur,
      };
    });

    // =====================================================
    // SHADOW PAYMENTS
    // =====================================================

    const paymentTransactions = result.payments.map((item) => ({
      id: item.id,

      kasir: item.transactionPayment.kasir,

      keterangan: item.transactionPayment.keterangan,

      metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

      jenis: item.jenis as TRANSACTION_PAYMENT_STATUS_TYPE,

      createdAt: item.createdAt,

      // =================================================
      // SHADOW PAYMENT
      // =================================================

      nominal: Number(item.shadowNominal),

      diBayar: Number(item.shadowDibayar),

      kembalian: Number(item.shadowKembalian),
    }));

    // =====================================================
    // RESPONSE
    // =====================================================

    return {
      // ===================================================
      // HEADER
      // ===================================================

      id: transaction.id,

      nomorTransaksi: transaction.nomorTransaksi,

      // ===================================================
      // TOTAL ITEM
      //
      // Menggunakan quantity dari shadow detail.
      // ===================================================

      totalItem: result.details.reduce(
        (total, detail) => total + Number(detail.quantity),
        0,
      ),

      // ===================================================
      // SHADOW TOTAL
      // ===================================================

      totalDiskon: Number(result.shadowTotalDiskon),

      totalBayar: Number(result.shadowTotalBayar),

      totalDiBayar: Number(result.shadowTotalDiBayar),

      // ===================================================
      // TRANSACTION
      // ===================================================

      metodePembayaran: transaction.metodePembayaran as PAYMENT_METHOD_TYPE,

      status: transaction.status as TRANSACTION_STATUS_TYPE,

      tanggalBooking: transaction.tanggalBooking,

      completedAt: transaction.completedAt,

      createdAt: transaction.createdAt,

      updatedAt: transaction.updatedAt,

      // ===================================================
      // ONGKIR
      //
      // Ongkir tidak diubah oleh shadow.
      // ===================================================

      ongkir: Number(transaction.ongkir ?? 0),

      // ===================================================
      // PELANGGAN
      // ===================================================

      pelanggan,

      // ===================================================
      // KASIR
      // ===================================================

      kasir: transaction.kasir
        ? {
            id: transaction.kasir.id,

            nama: transaction.kasir.nama,

            username: transaction.kasir.username,

            isActive: transaction.kasir.isActive,
          }
        : null,

      // ===================================================
      // TEMPO
      // ===================================================

      tempo: responseTempo,

      // ===================================================
      // DETAILS
      // ===================================================

      details: responseDetails,

      // ===================================================
      // PAYMENTS
      // ===================================================

      paymentTransactions,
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
      // COMPLETED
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
        // =================================================
        // SHADOW TOTAL
        // =================================================

        shadowTotalBayar: true,

        // =================================================
        // TRANSACTION
        // =================================================

        transaction: {
          select: {
            id: true,

            nomorTransaksi: true,

            completedAt: true,

            metodePembayaran: true,

            status: true,

            ongkir: true,

            // =================================================
            // PELANGGAN
            //
            // Hanya diperlukan karena response transaksi
            // membutuhkan object pelanggan.
            // =================================================

            pelanggan: {
              select: {
                id: true,
                nama: true,
                noWa: true,
              },
            },
          },
        },

        // =================================================
        // SHADOW TEMPO
        // =================================================

        tempo: {
          select: {
            status: true,
          },
        },

        // =================================================
        // SHADOW DETAILS
        // =================================================

        details: {
          select: {
            produkId: true,
            quantity: true,
          },
        },
      },
    });

    // =====================================================
    // STATISTIK
    // =====================================================

    const totalTransaksi = result.length;

    // =====================================================
    // TOTAL OMZET
    //
    // shadowTotalBayar masih termasuk ongkir.
    //
    // Sesuai konsep shadow:
    //
    // omzet = shadowTotalBayar - ongkir
    // =====================================================

    const totalOmzet = result.reduce((acc, trx) => {
      const shadowTotalBayar = Number(trx.shadowTotalBayar);

      const ongkir = Number(trx.transaction.ongkir ?? 0);

      return acc + Math.max(shadowTotalBayar - ongkir, 0);
    }, 0);

    // =====================================================
    // RATA-RATA TRANSAKSI
    // =====================================================

    const totalRataRataTransaksi =
      totalTransaksi === 0 ? 0 : totalOmzet / totalTransaksi;

    // =====================================================
    // TOTAL ITEM TERJUAL
    // =====================================================

    const totalItemTerjual = result.reduce(
      (acc, trx) =>
        acc +
        trx.details.reduce(
          (detailTotal, detail) => detailTotal + detail.quantity,
          0,
        ),
      0,
    );

    // =====================================================
    // TOTAL PRODUK TERJUAL
    // =====================================================

    const totalProdukTerjual = new Set(
      result.flatMap((trx) => trx.details.map((detail) => detail.produkId)),
    ).size;

    // =====================================================
    // RESPONSE
    // =====================================================

    return {
      data: {
        // =================================================
        // PELANGGAN
        // =================================================

        pelanggan,

        // =================================================
        // STATISTIK
        // =================================================

        statistik: {
          totalTransaksi,

          totalOmzet,

          totalRataRataTransaksi,

          totalProdukTerjual,

          totalItemTerjual,
        },

        // =================================================
        // TRANSAKSI
        // =================================================

        transaksi: result.map((item) => ({
          id: item.transaction.id,

          nomorTransaksi: item.transaction.nomorTransaksi,

          pelanggan: item.transaction.pelanggan,

          metodePembayaran: item.transaction
            .metodePembayaran as PAYMENT_METHOD_TYPE,

          // =================================================
          // SHADOW TOTAL BAYAR
          // =================================================

          totalBayar: Number(item.shadowTotalBayar),

          // =================================================
          // SHADOW TOTAL ITEM
          // =================================================

          totalItem: item.details.reduce(
            (total, detail) => total + detail.quantity,
            0,
          ),

          completedAt: item.transaction.completedAt,

          status: item.transaction.status as TRANSACTION_STATUS_TYPE,

          // =================================================
          // SHADOW TEMPO
          // =================================================

          statusTempo: item.tempo?.status as TEMPO_STATUS_TYPE,
        })),
      },

      // ===================================================
      // META
      // ===================================================

      meta: {
        totalData,

        totalPage,

        currentPage,

        limit,
      },
    };
  }
}
