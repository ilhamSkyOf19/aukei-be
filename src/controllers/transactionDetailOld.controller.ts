import { NextFunction, Request, Response } from "express";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ResponseTransactionDetailOldType } from "../models/transactionDetailOld.model";
import { TransactiondetailOldServices } from "../services/transactionDetailOld.service";
import { TransactionServices } from "../services/transaction.service";
import { isMoreThanDays } from "../helpers/helpers";

export class TransactionDetailOldControllers {
  static async createOld(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionDetailOldType[] | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { id: transactionId } = res.locals.validatedParams;

      // get complated transaction
      const getComplatedAt = await TransactionServices.getComplated({
        id: transactionId,
      });

      if (
        getComplatedAt.completedAt &&
        isMoreThanDays(getComplatedAt.completedAt, 3)
      ) {
        return ResponseResult.error(
          res,
          400,
          "Transaksi sudah lebih dari 3 hari",
        );
      }

      // get transaction details
      const transactionDetails =
        await TransactionDetailServices.findManyByTransactionId({
          transactionId,
        });

      if (!transactionDetails || !transactionDetails.length) {
        return ResponseResult.error(
          res,
          400,
          "Data transaksi detail tidak ditemukan",
        );
      }

      // create transaction details old
      const service = await TransactiondetailOldServices.createMany(
        transactionDetails.map((item) => ({
          transactionDetailId: item.id,
          transactionId,
          produkId: item.produk.id,
          namaProduk: item.produk.nama,
          kodeProduk: item.produk.kode,
          quantity: item.quantity,
          hargaJual: item.hargaJual,
          totalHarga: item.totalHarga,
          diskon: item.diskon,
          subtotal: item.subtotal,
          hpp: item.hpp,
          laba: item.laba,
        })),
      );

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  //   delete
  static async deleteByTransactionId(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      const service =
        await TransactiondetailOldServices.deleteByTransactionId(id);

      if (!service) {
        return ResponseResult.error(res, 404, "transaction tidak ditemukan");
      }

      return ResponseResult.successNoContent(
        res,
        "success delete transaction detail old",
      );
    } catch (error) {
      next(error);
    }
  }
}
