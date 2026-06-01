import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { CreateBarangKeluarDetailType } from "../models/barangKeluarDetail.model";
import { BarangKeluarDetailServices } from "../services/barangKeluarDetail.service";
import { ResponseBarangKeluarWithDetailType } from "../models/barangKeluar.model";

export class BarangKeluarDetailControllers {
  // add produk masuk
  static async addBarangKeluar(
    req: Request<{}, {}, CreateBarangKeluarDetailType>,
    res: Response<ResponseStructure<ResponseBarangKeluarWithDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { barangKeluarId, produks } = req.body;

      // find produks
      const findProduks = await ProdukServices.findManyProdukById(
        produks.map((item) => item.id),
      );

      // check
      if (findProduks.length !== produks.length) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // create barang keluar detail
      const service = await BarangKeluarDetailServices.addBarangKeluar({
        req: {
          barangKeluarId,
          produks,
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang keluar");
      }

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create barang keluar",
      );

      // service
    } catch (error) {
      next(error);
    }
  }
}
