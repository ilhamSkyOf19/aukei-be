import { endOfDay, startOfDay } from "date-fns";

import {
  CreateShadowTransactionType,
  ResponseCreateShadowTransactionType,
  ShadowTransactionResponseType,
} from "../models/shadowTransaction.model";
import prisma from "../libs/prisma";
import { AppError } from "../types/response.type";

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
      // HANYA NON-TEMPO
      // =========================================================

      const transactions = await tx.transaction.findMany({
        where: {
          status: "COMPLETED",

          completedAt: {
            gte: startDateTime,
            lte: endDateTime,
          },

          // Tidak mengambil transaksi yang memiliki Tempo
          tempo: {
            is: null,
          },

          // Double protection
          NOT: {
            metodePembayaran: "TEMPO",
          },
        },

        include: {
          details: true,
          transactionPayments: true,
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

        // Ongkir tetap disimpan sebagai nilai asli.
        //
        // Ongkir:
        // - bukan omzet
        // - tidak terkena shadow
        // - tetap masuk total tagihan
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

        const shadowDetails = [];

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
          // PENTING:
          // Gunakan detail.laba karena nilai tersebut
          // sudah merupakan laba sebenarnya dari transaksi.
          //
          // JANGAN lagi menggunakan:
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
          // laba asli  = 500.000
          // shadow     = 20%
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
          //
          // Dengan demikian harga shadow
          // tidak boleh berada di bawah HPP.
          // =====================================================

          const shadowSubtotal = hpp + shadowLaba;

          // =====================================================
          // SHADOW DISKON
          //
          // Diskon asli tetap dipertahankan.
          // Shadow bukan tambahan diskon.
          // =====================================================

          const shadowDiskon = originalDiskon;

          // =====================================================
          // SHADOW TOTAL HARGA
          //
          // Sama seperti struktur transaksi detail:
          // subtotal + diskon
          // =====================================================

          const shadowTotalHarga = shadowSubtotal + shadowDiskon;

          // =====================================================
          // SHADOW HARGA JUAL
          //
          // Karena subtotal merupakan total detail,
          // bagi dengan quantity untuk mendapatkan harga
          // jual shadow per unit.
          // =====================================================

          const shadowHargaJual =
            detail.quantity > 0
              ? shadowTotalHarga / detail.quantity
              : shadowTotalHarga;

          // =====================================================
          // SHADOW LABA FINAL
          //
          // Tetap berdasarkan shadow subtotal - HPP.
          //
          // Nilainya secara matematis sama dengan shadowLaba,
          // tetapi ini memastikan nilai yang disimpan konsisten
          // dengan shadowSubtotal dan HPP.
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

              // HPP ASLI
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
        // INI ADALAH OMZET SHADOW
        //
        // Ongkir TIDAK masuk ke sini.
        // =======================================================

        const shadowTotalProduk = shadowDetails.reduce(
          (total, detail) => total + detail.shadowSubtotal,
          0,
        );

        // =======================================================
        // SHADOW TOTAL BAYAR
        //
        // Total bayar customer tetap mencakup ongkir.
        //
        // Jadi:
        //
        // shadowTotalBayar
        // =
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
        // Digunakan untuk menyesuaikan nilai pembayaran
        // terhadap total tagihan shadow.
        //
        // Contoh:
        //
        // original total bayar = 731.000
        // shadow total bayar   = 615.000
        //
        // factor =
        // 615.000 / 731.000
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
        // SHADOW PAYMENTS
        // =======================================================

        const shadowPayments = [];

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
          // Saat ini mengikuti proporsi shadow total bayar.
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

          details: shadowDetails,

          payments: shadowPayments,

          // Ongkir ditambahkan di response
          // untuk memudahkan laporan omzet.
          ongkir,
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
}
