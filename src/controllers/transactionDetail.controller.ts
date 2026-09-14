import { NextFunction, Request, Response } from "express";
import {
  ResponseTransactionDetailType,
  UpdateHargaAndDiskonForRequestType,
  UpdateTransactionDetailOldType,
} from "../models/transactionDetail.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { TransactionServices } from "../services/transaction.service";

export class TransactionDetailControllers {
  // update
  static async updateHargaAndDiskon(
    req: Request<{}, {}, UpdateHargaAndDiskonForRequestType>,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { id: transactionDetailId } = res.locals.validatedParams;

      // get body
      const { hargaJual, diskon } = req.body;

      // get transaction detail
      const findTransactionDetail = await TransactionDetailServices.findById({
        id: transactionDetailId,
      });

      if (!findTransactionDetail) {
        return ResponseResult.error(
          res,
          400,
          "Data transaksi detail tidak ditemukan",
        );
      }

      const finalHargaJual = hargaJual ?? findTransactionDetail.hargaJual;
      const finalDiskon = diskon ?? findTransactionDetail.diskon;

      // Total transaksi (seluruh pesanan)
      const totalHarga = finalHargaJual * findTransactionDetail.quantity;
      const subtotal = totalHarga - finalDiskon;

      // Laba hanya dari barang yang sudah dikirim
      let laba: number = totalHarga - (findTransactionDetail.hpp ?? 0);

      // if (
      //   findTransactionDetail.quantityDelivered > 0 &&
      //   findTransactionDetail.hpp !== null
      // ) {
      //   const totalHargaDelivered =
      //     finalHargaJual * findTransactionDetail.quantityDelivered;

      //   laba = totalHargaDelivered - findTransactionDetail.hpp - finalDiskon;
      // }

      // update detail
      const service = await TransactionDetailServices.update({
        transactionDetailId,
        hargaJual: finalHargaJual,
        diskon: finalDiskon,
        totalHarga,
        subtotal,
        laba,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Data transaksi detail tidak ditemukan",
        );
      }

      // Ambil ulang seluruh detail transaksi
      const transactionDetails =
        await TransactionDetailServices.findManyByTransactionId({
          transactionId: findTransactionDetail.transactionId,
        });

      if (!transactionDetails) {
        return ResponseResult.error(
          res,
          400,
          "Data transaksi detail tidak ditemukan",
        );
      }

      let totalBayar = 0;
      let totalDiskon = 0;

      for (const item of transactionDetails) {
        totalBayar += item.subtotal;
        totalDiskon += item.diskon;
      }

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

  static async updateOld(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType[] | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { id: transactionId } = res.locals.validatedParams;

      // update transaction details dengan data lama
      const service = await TransactionDetailServices.updateOld({
        transactionId,
      });

      if (!service.length) {
        return ResponseResult.error(
          res,
          400,
          "Data transaksi detail lama tidak ditemukan",
        );
      }

      // Ambil ulang seluruh detail transaksi
      const transactionDetails =
        await TransactionDetailServices.findManyByTransactionId({
          transactionId,
        });

      if (!transactionDetails) {
        return ResponseResult.error(
          res,
          400,
          "Data transaksi detail tidak ditemukan",
        );
      }

      let totalBayar = 0;
      let totalDiskon = 0;

      for (const item of transactionDetails) {
        totalBayar += item.subtotal;
        totalDiskon += item.diskon;
      }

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
