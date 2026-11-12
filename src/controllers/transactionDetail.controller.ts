import { NextFunction, Request, Response } from "express";
import {
  RequestUpdateTransactionDetailType,
  ResponseTransactionDetailType,
} from "../models/transactionDetail.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { TransactionServices } from "../services/transaction.service";
import { ProdukServices } from "../services/produk.service";

export class TransactionDetailControllers {
  // UPDATE HARGA, DISKON, DAN JUMLAH

  static async updateProdukDetail(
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
      const { hargaJual, diskon, quantity, produkId } = req.body;

      // Cari detail transaksi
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

      // Identifikasi apakah produk diganti
      const isGantiProduk =
        produkId !== undefined && produkId !== findTransactionDetail.produk.id;

      // Data produk baru
      let findProduk = null;

      if (isGantiProduk) {
        findProduk = await ProdukServices.findById({
          id: produkId,
        });

        if (!findProduk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        if (!findProduk.isActive) {
          return ResponseResult.error(res, 400, "Produk tidak aktif");
        }
      }

      // Tentukan produk yang digunakan
      const finalProdukId =
        isGantiProduk && findProduk
          ? findProduk.id
          : findTransactionDetail.produk.id;

      // Tentukan nilai transaksi
      const finalHargaJual = hargaJual ?? findTransactionDetail.hargaJual;

      const finalDiskon = diskon ?? findTransactionDetail.diskon;

      const finalQty = quantity ?? findTransactionDetail.quantity;

      // Hitung total harga dan subtotal
      const totalHarga = finalHargaJual * finalQty;
      const subtotal = totalHarga - finalDiskon;

      /*
       * Jika produk diganti pada booking yang belum diserahkan,
       * HPP dan laba direset.
       *
       * HPP akan dihitung kembali ketika barang diserahkan.
       */
      const finalHpp = isGantiProduk ? 0 : (findTransactionDetail.hpp ?? 0);

      const laba = isGantiProduk ? 0 : subtotal - finalHpp;

      // Update detail transaksi
      const service = await TransactionDetailServices.update({
        transactionDetailId,
        ...(isGantiProduk && {
          produkId: finalProdukId,
        }),

        hargaJual: finalHargaJual,
        diskon: finalDiskon,
        quantity: finalQty,
        totalHarga,
        subtotal,
        hpp: finalHpp,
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

  // delete
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      // Cari detail transaksi
      const findTransactionDetail = await TransactionDetailServices.findById({
        id,
      });

      if (!findTransactionDetail) {
        return ResponseResult.error(
          res,
          404,
          "Data detail transaksi tidak ditemukan",
        );
      }

      // check count
      const { count } =
        await TransactionDetailServices.getCountDetailsByTransactionId({
          transactionId: findTransactionDetail.transactionId,
        });

      if (count === 1) {
        return ResponseResult.error(
          res,
          400,
          "Tidak bisa menghapus detail transaksi karena masih ada detail transaksi lain",
        );
      }

      const service = await TransactionDetailServices.delete({ id });

      if (!service) {
        return ResponseResult.error(
          res,
          404,
          "Data detail transaksi tidak ditemukan",
        );
      }

      return ResponseResult.successNoContent(
        res,
        "Detail transaksi berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
