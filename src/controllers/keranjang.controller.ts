import { NextFunction, Request, Response } from "express";
import {
  CreateKeranjangType,
  ResponseKeranjangType,
  UpdateKeranjangType,
} from "../models/keranjang.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PelangganServices } from "../services/pelanggan.service";
import { KeranjangServices } from "../services/keranjang.service";
import { TransactionControllers } from "./transaction.controller";
import { TRANSACTION_STATUS_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";

export class KeranjangControllers {
  // create for keranjang
  static async create(
    req: AuthRequest<{}, {}, CreateKeranjangType>,
    res: Response<ResponseStructure<ResponseKeranjangType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { details, pelangganId } = req.body;

      // get id
      const kasirId = req.data?.id;

      //   find pelanggan
      const findPelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      // check cart
      const findCart =
        await KeranjangServices.checkTransactionKeranjangByPelangganId(
          pelangganId,
        );

      // check
      if (findCart) {
        return ResponseResult.error(res, 400, "Sudah ada transaksi keranjang", [
          "existing_keranjang",
        ]);
      }

      // get data details
      const thisDetails = await TransactionControllers.details({
        details,
        statusTransaction: TRANSACTION_STATUS_TYPE.CART,
      });

      //   check
      if (!thisDetails) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        thisDetails;

      //   service
      const service = await KeranjangServices.create({
        req: {
          kasirId: kasirId!,
          status: TRANSACTION_STATUS_TYPE.CART,
          pelangganId: findPelanggan.id,
          totalItem,
          totalDiskon: totalDiskonAll,
          totalBayar: totalBayarAll,
          details: dataDetails,
        },
      });

      //   check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      //   response
      return ResponseResult.success<ResponseKeranjangType | null>(
        service,
        res,
        201,
        "success create",
      );
    } catch (error) {
      next(error);
    }
  }

  // update for keranjang
  static async update(
    req: AuthRequest<{}, {}, UpdateKeranjangType>,
    res: Response<
      ResponseStructure<ResponseKeranjangType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get id
      const kasirId = req.data?.id;

      // get body
      const { details } = req.body;

      // check keranjang
      const findKeranjang = await KeranjangServices.checkById(id);

      // check
      if (!findKeranjang) {
        return ResponseResult.error(res, 400, "Keranjang tidak ditemukan");
      }

      // get data details
      const thisDetails = await TransactionControllers.details({
        details,
        statusTransaction: TRANSACTION_STATUS_TYPE.CART,
      });

      //   check
      if (!thisDetails) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        thisDetails;

      //   service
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

      //   check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal mengubah keranjang");
      }

      //   response
      return ResponseResult.success<ResponseKeranjangType | null>(
        service,
        res,
        201,
        "success create",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findByPelangganId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseKeranjangType | null>,
      {
        validatedParams: { pelangganId: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { pelangganId } = res.locals.validatedParams;

      // call service
      const service = await KeranjangServices.findForKeranjangByPelangganId({
        pelangganId,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseKeranjangType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  // delete by pelanggan
  static async deleteByIdAndByPelanggan(
    req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedParams: { id: number; pelangganId: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get ids
      const { id, pelangganId } = res.locals.validatedParams;

      // call service
      await KeranjangServices.deleteByIdAndPelangganId({ id, pelangganId });

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }

  // delete produk details by keranjang id , produk id
  static async deleteProdukInKeranjang(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get ids
      const { id } = res.locals.validatedParams;

      // call service
      const service = await KeranjangServices.deleteProdukInKeranjang({
        id,
      });

      // check service
      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus produk keranjang",
        );
      }

      // response
      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }
}
