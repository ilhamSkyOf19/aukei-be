import { NextFunction, Request, Response } from "express";
import {
  RequestSyncProdukType,
  ResponseAllPelangganType,
  ResponseAllProdukType,
} from "../models/sync.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { SyncService } from "../services/sync.service";

export class SyncControllers {
  // GET ALL PRODUK
  static async getProduk(
    req: Request<{}, {}, RequestSyncProdukType>,
    res: Response<ResponseStructure<ResponseAllProdukType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const { produk } = req.body;

      const service = await SyncService.getProduk({ produk });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data produk berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // DOWNLOAD GAMBAR PRODUK
  static async getProdukImage(
    req: Request<{ filename: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { filename } = req.params;

      const filePath = await SyncService.getProdukImage(filename);

      if (!filePath) {
        return res.status(404).json({
          success: false,
          message: "Gambar produk tidak ditemukan",
        });
      }

      return res.sendFile(filePath, {
        headers: {
          "Cache-Control": "private, max-age=3600",
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // GET ALL PELANGGAN
  static async getPelanggan(
    _req: Request,
    res: Response<ResponseStructure<ResponseAllPelangganType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await SyncService.getPelanggan();

      return ResponseResult.success(
        service,
        res,
        200,
        "Data pelanggan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }
}
