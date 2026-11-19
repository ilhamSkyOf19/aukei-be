import { NextFunction, Request, Response } from "express";
import {
  RequestCreateKeranjangType,
  ResponseKeranjangType,
  RequestUpdateKeranjangType,
} from "../models/keranjang.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { KeranjangServices } from "../services/keranjang.service";
import { TransactionControllers } from "./transaction.controller";
import { TRANSACTION_STATUS_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import { TransactionServices } from "../services/transaction.service";

export class KeranjangControllers {
  // CREATE KERANJANG
  static async create(
    _req: Request<{}, {}, RequestCreateKeranjangType>,
    res: Response<ResponseStructure<ResponseKeranjangType | null>>,
    next: NextFunction,
  ) {
    try {
      // Cari transaksi draft
      const findTransaction =
        await TransactionServices.findTransaksiDraftOrBooking();

      if (!findTransaction) {
        return ResponseResult.error(res, 400, "Transaksi tidak ditemukan");
      }

      // Buat keranjang
      const service = await KeranjangServices.create({
        req: { transactionId: findTransaction.id },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat keranjang");
      }

      return ResponseResult.success<ResponseKeranjangType | null>(
        service,
        res,
        201,
        "Keranjang berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE KERANJANG
  static async update(
    req: AuthRequest<{}, {}, RequestUpdateKeranjangType>,
    res: Response<
      ResponseStructure<ResponseKeranjangType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const kasirId = req.data?.id;
      const { details } = req.body;

      // Periksa keranjang
      const findKeranjang = await KeranjangServices.checkById(id);

      if (!findKeranjang) {
        return ResponseResult.error(res, 404, "Keranjang tidak ditemukan");
      }

      // Hitung detail transaksi
      const thisDetails = await TransactionControllers.details({
        details,
        statusTransaction: TRANSACTION_STATUS_TYPE.CART,
      });

      if (!thisDetails) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        thisDetails;

      // Perbarui keranjang
      const service = await KeranjangServices.update({
        id,
        req: {
          kasirId: kasirId!,
          status: TRANSACTION_STATUS_TYPE.CART,
          totalItem,
          totalDiskon: totalDiskonAll,
          totalBayar: totalBayarAll,
          details: dataDetails,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal memperbarui keranjang");
      }

      return ResponseResult.success<ResponseKeranjangType | null>(
        service,
        res,
        200,
        "Keranjang berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND BY ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseKeranjangType | null>,
      {
        validatedParams: { keranjangId: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { keranjangId } = res.locals.validatedParams;

      const service = await KeranjangServices.findForKeranjangById({
        keranjangId,
      });

      if (!service) {
        return ResponseResult.error(res, 404, "Data keranjang tidak ditemukan");
      }

      return ResponseResult.success<ResponseKeranjangType | null>(
        service,
        res,
        200,
        "Data keranjang berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE KERANJANG BERDASARKAN PELANGGAN
  static async deleteByIdAndByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedParams: { id: number; pelangganId: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, pelangganId } = res.locals.validatedParams;

      await KeranjangServices.deleteByIdAndPelangganId({
        id,
        pelangganId,
      });

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }

  // DELETE PRODUK DALAM KERANJANG
  static async deleteProdukInKeranjang(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await KeranjangServices.deleteProdukInKeranjang({
        id,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus produk dari keranjang",
        );
      }

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }
}
