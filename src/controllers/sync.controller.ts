import { NextFunction, Request, Response } from "express";
import { ResponseAllPelanggan, ResponseAllProduk } from "../models/sync.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { SyncService } from "../services/sync.service";

export class SyncControllers {
  // get all produk
  static async getProduk(
    _req: Request,
    res: Response<ResponseStructure<ResponseAllProduk[] | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await SyncService.getProduk();

      return ResponseResult.success(service, res, 200, "success get produk");
    } catch (error) {
      next(error);
    }
  }

  // get all pelanggan
  static async getPelanggan(
    _req: Request,
    res: Response<ResponseStructure<ResponseAllPelanggan[] | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await SyncService.getPelanggan();

      return ResponseResult.success(service, res, 200, "success get pelanggan");
    } catch (error) {
      next(error);
    }
  }
}
