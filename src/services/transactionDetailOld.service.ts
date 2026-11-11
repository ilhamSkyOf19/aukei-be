import prisma from "../libs/prisma";
import {
  RequestCreateTransactionDetailsOldType,
  ResponseTransactionDetailOldType,
} from "../models/transactionDetailOld.model";
import { TRANSACTION_PAYMENT_STATUS_TYPE } from "../types/constant.types";

export class TransactiondetailOldServices {
  // CREATE
  static async createMany(
    req: RequestCreateTransactionDetailsOldType,
  ): Promise<ResponseTransactionDetailOldType[]> {
    if (!req.length) {
      return [];
    }

    await prisma.transactionDetailOld.createMany({
      data: req.map((item) => ({
        transactionDetailId: item.transactionDetailId,
        transactionId: item.transactionId,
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
      skipDuplicates: true,
    });

    const result = await prisma.transactionDetailOld.findMany({
      where: {
        transactionId: req[0].transactionId,
        produkId: {
          in: req.map((item) => item.produkId),
        },
      },
    });

    return result.map((item) => ({
      id: item.id,
      transactionDetailId: item.transactionDetailId,
      transactionId: item.transactionId,
      produkId: item.produkId,
      namaProduk: item.namaProduk,
      kodeProduk: item.kodeProduk,
      quantity: item.quantity,
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
      hpp: item.hpp !== null ? Number(item.hpp) : null,
      laba: item.laba !== null ? Number(item.laba) : null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  }

  //   delete by transaction id
  static async deleteByTransactionId(transactionId: number): Promise<boolean> {
    const result = await prisma.$transaction(async (tx) => {
      const oldDetails = await tx.transactionDetailOld.findMany({
        where: {
          transactionId,
        },
        select: {
          transactionDetailId: true,
          produkId: true,
          quantity: true,
        },
      });

      const currentDetails = await tx.transactionDetail.findMany({
        where: {
          transactionId,
        },
        select: {
          id: true,
          produkId: true,
          quantity: true,
        },
      });

      const transaction = await tx.transaction.findUnique({
        where: {
          id: transactionId,
        },
        select: {
          id: true,
          totalDiBayar: true,
          ongkir: true,
        },
      });

      if (!transaction) {
        return false;
      }

      /*
       * ============================================================
       * UPDATE STOCK
       * ============================================================
       */

      // OLD ADA + CURRENT ADA
      //
      // Jika quantity sama:
      // tidak ada perubahan stok.
      //
      // Jika quantity berubah:
      // stok dikurangi berdasarkan quantity CURRENT.
      for (const oldDetail of oldDetails) {
        const currentDetail = currentDetails.find(
          (item) => item.id === oldDetail.transactionDetailId,
        );

        // OLD ADA + CURRENT TIDAK ADA
        // Detail dihapus dari transaksi.
        // Stok dikembalikan sebanyak quantity OLD.
        if (!currentDetail) {
          await tx.produk.update({
            where: {
              id: oldDetail.produkId,
            },
            data: {
              stok: {
                increment: oldDetail.quantity,
              },
            },
          });

          continue;
        }

        // Hitung selisih quantity.
        const difference = currentDetail.quantity - oldDetail.quantity;

        // Tidak ada perubahan quantity.
        if (difference === 0) {
          continue;
        }

        // OLD dan CURRENT berbeda.
        await tx.produk.update({
          where: {
            id: currentDetail.produkId,
          },
          data: {
            stok:
              difference > 0
                ? {
                    decrement: difference,
                  }
                : {
                    increment: Math.abs(difference),
                  },
          },
        });
      }

      // CURRENT ADA + OLD TIDAK ADA
      //
      // Berarti detail tersebut merupakan produk baru
      // yang ditambahkan ke transaksi.
      for (const currentDetail of currentDetails) {
        const oldDetail = oldDetails.find(
          (item) => item.transactionDetailId === currentDetail.id,
        );

        if (!oldDetail && currentDetail.quantity > 0) {
          await tx.produk.update({
            where: {
              id: currentDetail.produkId,
            },
            data: {
              stok: {
                decrement: currentDetail.quantity,
              },
            },
          });
        }
      }

      /*
       * ============================================================
       * HITUNG ULANG TOTAL TRANSAKSI
       * ============================================================
       */

      const finalDetails = await tx.transactionDetail.findMany({
        where: {
          transactionId,
        },
        select: {
          quantity: true,
          diskon: true,
          subtotal: true,
        },
      });

      let totalItem = 0;
      let totalDiskon = 0;
      let totalBayar = 0;

      for (const detail of finalDetails) {
        totalItem += detail.quantity;
        totalDiskon += Number(detail.diskon);
        totalBayar += Number(detail.subtotal);
      }

      /*
       * ============================================================
       * HITUNG KEMBALIAN
       * ============================================================
       */

      const totalDiBayar = Number(transaction.totalDiBayar ?? 0);

      const kembalian =
        totalDiBayar > totalBayar ? totalDiBayar - totalBayar : 0;

      /*
       * ============================================================
       * UPDATE TRANSACTION
       * ============================================================
       */

      await tx.transaction.update({
        where: {
          id: transactionId,
        },
        data: {
          totalItem,
          totalDiskon,
          totalBayar: totalBayar + Number(transaction.ongkir ?? 0),
        },
      });

      /*
       * ============================================================
       * UPDATE TRANSACTION PAYMENT
       * ============================================================
       */

      await tx.transactionPayment.updateMany({
        where: {
          transactionId,
          jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
        },
        data: {
          kembalian,
        },
      });

      /*
       * ============================================================
       * HAPUS SNAPSHOT OLD
       * ============================================================
       */

      await tx.transactionDetailOld.deleteMany({
        where: {
          transactionId,
        },
      });

      return true;
    });

    return result;
  }
}
