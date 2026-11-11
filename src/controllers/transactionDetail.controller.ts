import { NextFunction, Request, Response } from "express";
import {
  RequestUpdateTransactionDetailType,
  ResponseTransactionDetailType,
} from "../models/transactionDetail.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { TransactionServices } from "../services/transaction.service";

export class TransactionDetailControllers {
  // UPDATE HARGA, DISKON, DAN JUMLAH
  static async updateHargaAndDiskonAndQty(
    req: Request<{}, {}, RequestUpdateTransactionDetailType>,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: transactionDetailId } = res.locals.validatedParams;
      const { hargaJual, diskon, quantity } = req.body;

      const findTransactionDetail = await TransactionDetailServices.findById({
        id: transactionDetailId,
      });

      if (!findTransactionDetail) {
        return ResponseResult.error(
          res,
          400,
          "Detail transaksi tidak ditemukan",
        );
      }

      const finalHargaJual = hargaJual ?? findTransactionDetail.hargaJual;

      const finalDiskon = diskon ?? findTransactionDetail.diskon;

      const finalQty = quantity ?? findTransactionDetail.quantity;

      // Hitung total harga dan subtotal
      const totalHarga = finalHargaJual * finalQty;
      const subtotal = totalHarga - finalDiskon;

      // Hitung laba
      const laba = totalHarga - (findTransactionDetail.hpp ?? 0);

      const service = await TransactionDetailServices.update({
        transactionDetailId,
        hargaJual: finalHargaJual,
        diskon: finalDiskon,
        quantity: finalQty,
        totalHarga,
        subtotal,
        laba,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui detail transaksi",
        );
      }

      // Ambil seluruh detail transaksi
      const transactionDetails =
        await TransactionDetailServices.findManyByTransactionId({
          transactionId: findTransactionDetail.transactionId,
        });

      if (!transactionDetails) {
        return ResponseResult.error(
          res,
          400,
          "Data detail transaksi tidak ditemukan",
        );
      }

      // Hitung ulang total pembayaran dan diskon
      const { totalBayar, totalDiskon } = transactionDetails.reduce(
        (total, item) => ({
          totalBayar: total.totalBayar + item.subtotal,
          totalDiskon: total.totalDiskon + item.diskon,
        }),
        {
          totalBayar: 0,
          totalDiskon: 0,
        },
      );

      await TransactionServices.updateTotalBayarAndDiskon({
        transactionId: findTransactionDetail.transactionId,
        totalBayar,
        totalDiskon,
      });

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  // UPDATE MENGGUNAKAN DATA DETAIL LAMA
  static async updateOld(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType[] | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: transactionId } = res.locals.validatedParams;

      const service = await TransactionDetailServices.updateOld({
        transactionId,
      });

      if (!service.length) {
        return ResponseResult.error(
          res,
          400,
          "Data detail transaksi lama tidak ditemukan",
        );
      }

      // Ambil seluruh detail transaksi
      const transactionDetails =
        await TransactionDetailServices.findManyByTransactionId({
          transactionId,
        });

      if (!transactionDetails) {
        return ResponseResult.error(
          res,
          400,
          "Data detail transaksi tidak ditemukan",
        );
      }

      // Hitung ulang total pembayaran dan diskon
      const { totalBayar, totalDiskon } = transactionDetails.reduce(
        (total, item) => ({
          totalBayar: total.totalBayar + item.subtotal,
          totalDiskon: total.totalDiskon + item.diskon,
        }),
        {
          totalBayar: 0,
          totalDiskon: 0,
        },
      );

      await TransactionServices.updateTotalBayarAndDiskon({
        transactionId,
        totalBayar,
        totalDiskon,
      });

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }
}
