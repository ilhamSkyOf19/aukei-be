import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { CreateBarangMasukDetailType } from "../models/barangMasukDetail.model";
import { ResponseBarangMasukWithDetailType } from "../models/barangMasuk.model";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";

export class BarangMasukDetailControllers {
  // add produk masuk
  static async addBarangMasuk(
    req: Request<{}, {}, CreateBarangMasukDetailType>,
    res: Response<ResponseStructure<ResponseBarangMasukWithDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { barangMasukId, produks } = req.body;

      // find produks
      const findProduks = await ProdukServices.findManyProdukById(
        produks.map((item) => item.id),
      );

      // check
      if (findProduks.length !== produks.length) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // get stok
      const getFinalStok: ({
        id: number;
        stok: number;
      } | null)[] = findProduks.map((item) => {
        const req = produks.find((prod) => prod.id === item.id);

        // check
        if (!req) {
          return null;
        }

        // get kepingan
        const getKepingan = item.isiPerBox * req.jumlahBox;

        // return
        return {
          id: item.id,
          stok: item.stok + getKepingan,
        };
      });

      if (getFinalStok.some((item) => item === null)) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // create barang masuk detail
      const service = await BarangMasukDetailServices.addBarangMasuk({
        finalStock: getFinalStok.map((item) => item!),
        req: {
          barangMasukId,
          produks,
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");
      }

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create barang masuk",
      );

      // service
    } catch (error) {
      next(error);
    }
  }
}
