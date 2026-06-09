import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ResponseNotifikasiGlobalType } from "../models/notifikasiGlobal.model";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";

export class NotifikasiGlobalControllers {
  // find all
  static async findAll(
    req: Request,
    res: Response<ResponseStructure<ResponseNotifikasiGlobalType | null>>,
    next: NextFunction,
  ) {
    try {
      let data: ResponseNotifikasiGlobalType | null = null;

      // call notifikasi produk
      const notifikasi = await NotifikasiProdukServices.findAll();

      // check length
      if (notifikasi && notifikasi.length > 0) {
        // push notifikasi produk
        data = {
          notifikasiProduk: notifikasi,
        };
      }

      return ResponseResult.success<ResponseNotifikasiGlobalType | null>(
        data,
        res,
        200,
        "success find all notifikasi global",
      );
    } catch (error) {
      next(error);
    }
  }
}
