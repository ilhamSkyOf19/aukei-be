import prisma from "../libs/prisma";
import { ResponseTransactionPaymentOldType } from "../models/transactionPaymentOld.model";
import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
} from "../types/constant.types";
import { AppError } from "../types/response.type";

export class TransactionPaymentOldServices {
  // create
  static async upsert(
    transactionId: number,
  ): Promise<ResponseTransactionPaymentOldType> {
    // 1. Cari transaksi berdasarkan ID
    const transaction = await prisma.transaction.findUnique({
      where: {
        id: transactionId,
      },
      select: {
        id: true,
        ongkir: true,
        totalDiskon: true,
        totalBayar: true,
        totalDiBayar: true,
        transactionPayments: {
          where: {
            jenis: TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN,
          },
          orderBy: {
            updatedAt: "desc",
          },
          take: 1,
          select: {
            metodePembayaran: true,
          },
        },
      },
    });

    if (!transaction) {
      throw new AppError("Transaction not found");
    }

    const payment = transaction.transactionPayments[0];

    // 2. Simpan snapshot pembayaran lama
    const result = await prisma.transactionPaymentOld.upsert({
      where: {
        transactionId: transaction.id,
      },
      create: {
        transactionId: transaction.id,
        ongkir: transaction.ongkir,
        totalDiskon: transaction.totalDiskon,
        totalBayar: transaction.totalBayar,
        totalDiBayar: transaction.totalDiBayar,
        metodePembayaran: payment?.metodePembayaran ?? null,
      },
      update: {
        ongkir: transaction.ongkir,
        totalDiskon: transaction.totalDiskon,
        totalBayar: transaction.totalBayar,
        totalDiBayar: transaction.totalDiBayar,
        metodePembayaran: payment?.metodePembayaran ?? null,
      },
    });

    return {
      id: result.id,
      transactionId: result.transactionId,
      ongkir: result.ongkir !== null ? Number(result.ongkir) : null,
      totalDiskon: Number(result.totalDiskon),
      totalBayar: Number(result.totalBayar),
      totalDiBayar: Number(result.totalDiBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
    };
  }
}
