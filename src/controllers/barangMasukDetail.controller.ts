import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ResponseBarangMasukWithDetailType } from "../models/barangMasuk.model";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";
import {
  CreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_BARANG_MASUK_TYPE } from "../types/constant.types";

export class BarangMasukDetailControllers {
  // add produk masuk
  static async addBarangMasuk(
    req: Request<{}, {}, CreateBarangMasukDetailType>,
    res: Response<ResponseStructure<ResponseBarangMasukDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { barangMasukId, jumlahBox, produkId } = req.body;

      // get status barang masuk
      const getStatusBarangMasuk =
        await BarangMasukServices.getStatusById(barangMasukId);

      // check status posted
      if (getStatusBarangMasuk === STATUS_BARANG_MASUK_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada barang masuk yang sudah diposting",
        );
      }

      // find produks
      const findProduks = await ProdukServices.findById(produkId);

      // check
      if (!findProduks) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // create barang masuk detail
      const service = await BarangMasukDetailServices.addBarangMasuk({
        req: {
          barangMasukId,
          jumlahBox,
          produkId,
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");
      }

      return ResponseResult.success<ResponseBarangMasukDetailType | null>(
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

  // update produk masuk
  static async updateBarangMasuk(
    req: Request<{}, {}, UpdateBarangMasukDetailType>,
    res: Response<
      ResponseStructure<ResponseBarangMasukDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id } = res.locals.validatedParams;

      // get body
      const { jumlahBox, produkId } = req.body;

      // find produks
      const findProduks = await ProdukServices.findById(produkId);

      // check
      if (!findProduks) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // create barang masuk detail
      const service = await BarangMasukDetailServices.updateBarangMasuk({
        id,
        req: {
          jumlahBox,
          produkId,
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");
      }

      return ResponseResult.success<ResponseBarangMasukDetailType | null>(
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

  // delete produk masuk
  static async deleteBarangMasuk(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedParams: { id: number; status: STATUS_BARANG_MASUK_TYPE } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id, status } = res.locals.validatedParams;

      // find barang masuk by id
      const findBarangMasukDetail =
        await BarangMasukDetailServices.findById(id);

      // check
      if (!findBarangMasukDetail) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

      // check status
      if (status === STATUS_BARANG_MASUK_TYPE.POSTED) {
        // get stok
        const stok: number =
          findBarangMasukDetail.produk.isiPerBox *
          findBarangMasukDetail.jumlahBox;

        // decrement stok produk
        const decrementStok = await ProdukServices.decrementStok({
          id: findBarangMasukDetail.produk.id,
          stok,
        });

        // check decrement stok
        if (!decrementStok) {
          return ResponseResult.error(res, 400, "Gagal mengupdate stok produk");
        }
      }

      const service = await BarangMasukDetailServices.deleteById({ id });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
      }

      return ResponseResult.success(
        null,
        res,
        200,
        "Success delete barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }
}
