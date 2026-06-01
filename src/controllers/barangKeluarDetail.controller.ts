import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateBarangKeluarDetailType,
  ResponseBarangKeluarDetailType,
  UpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";
import { BarangKeluarDetailServices } from "../services/barangKeluarDetail.service";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangKeluarDetailControllers {
  // add produk Keluar
  static async addBarangKeluar(
    req: Request<{}, {}, CreateBarangKeluarDetailType>,
    res: Response<ResponseStructure<ResponseBarangKeluarDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { barangKeluarId, jumlahStok, produkId } = req.body;

      // find produks
      const getStatusBarangKeluar =
        await BarangKeluarDetailServices.getStatusById(barangKeluarId);

      // check
      if (getStatusBarangKeluar === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada barang keluar yang sudah diposting",
        );
      }

      // find produks
      const findProduks = await ProdukServices.findById(produkId);

      // check
      if (!findProduks) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // create barang keluar detail
      const service = await BarangKeluarDetailServices.addBarangKeluar({
        req: {
          barangKeluarId,
          jumlahStok,
          produkId,
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang keluar");
      }

      return ResponseResult.success<ResponseBarangKeluarDetailType | null>(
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

  // update produk Keluar
  static async updateBarangKeluar(
    req: Request<{}, {}, UpdateBarangKeluarDetailType>,
    res: Response<
      ResponseStructure<ResponseBarangKeluarDetailType | null>,
      { validatedParams: { id: number; status: STATUS_INVENTORI_TYPE } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id, status } = res.locals.validatedParams;

      // get body
      const { jumlahStok, produkId } = req.body;

      // find barang keluar detail
      const findBarangKeluarDetail =
        await BarangKeluarDetailServices.findById(id);

      // check
      if (!findBarangKeluarDetail) {
        return ResponseResult.error(res, 400, "Barang Keluar tidak ditemukan");
      }

      // find product is active
      if (produkId) {
        const findProduk = await ProdukServices.findById(produkId);

        // check
        if (!findProduk)
          return ResponseResult.error(res, 400, "Produk tidak active");

        // check same id
        if (findBarangKeluarDetail.produk.id === produkId)
          return ResponseResult.error(res, 400, "Produk tidak boleh sama");

        // check status
        if (status === STATUS_INVENTORI_TYPE.POSTED) {
          // update stock
          const updateStokProdukOld = await ProdukServices.incrementStok({
            id: findBarangKeluarDetail.produk.id,
            stok: findBarangKeluarDetail.jumlahStok,
          });

          if (!updateStokProdukOld) {
            return ResponseResult.error(
              res,
              400,
              "Gagal mengupdate stok produk",
            );
          }

          // decrement stok produk new
          const decrementStokProdukNew = await ProdukServices.decrementStok({
            id: findProduk.id,
            stok: jumlahStok ? jumlahStok : findBarangKeluarDetail.jumlahStok,
          });

          if (!decrementStokProdukNew) {
            return ResponseResult.error(
              res,
              400,
              "Gagal mengupdate stok produk",
            );
          }
        }
      }

      // check jumlah stok
      if (jumlahStok) {
        // check same jumlah stok
        if (findBarangKeluarDetail.jumlahStok === jumlahStok) {
          return ResponseResult.error(res, 400, "Jumlah stok tidak boleh sama");
        }
        // check status
        if (status === STATUS_INVENTORI_TYPE.POSTED) {
          // update stock old
          const updateStok = await ProdukServices.incrementStok({
            id: findBarangKeluarDetail.produk.id,
            stok: findBarangKeluarDetail.jumlahStok,
          });

          if (!updateStok) {
            return ResponseResult.error(res, 400, "Gagal mengupdate stok");
          }

          // decrement stok produk new
          const decrementStokProdukNew = await ProdukServices.decrementStok({
            id: findBarangKeluarDetail.produk.id,
            stok: jumlahStok,
          });

          if (!decrementStokProdukNew) {
            return ResponseResult.error(
              res,
              400,
              "Gagal mengupdate stok produk",
            );
          }
        }
      }

      // create barang Keluar detail
      const service = await BarangKeluarDetailServices.updateBarangKeluar({
        id,
        req: {
          jumlahStok,
          produkId,
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang Keluar");
      }

      return ResponseResult.success<ResponseBarangKeluarDetailType | null>(
        service,
        res,
        201,
        "Success create barang Keluar",
      );

      // service
    } catch (error) {
      next(error);
    }
  }

  // delete produk Keluar
  static async deleteBarangKeluar(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedParams: { id: number; status: STATUS_INVENTORI_TYPE } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id, status } = res.locals.validatedParams;

      // find barang keluar by id
      const findBarangKeluarDetail =
        await BarangKeluarDetailServices.findById(id);

      // check
      if (!findBarangKeluarDetail) {
        return ResponseResult.error(res, 404, "Barang Keluar tidak ditemukan");
      }

      // check status
      if (status === STATUS_INVENTORI_TYPE.POSTED) {
        // incremen stok produk
        const incrementStok = await ProdukServices.incrementStok({
          id: findBarangKeluarDetail.produk.id,
          stok: findBarangKeluarDetail.jumlahStok,
        });

        // check decrement stok
        if (!incrementStok) {
          return ResponseResult.error(res, 400, "Gagal mengupdate stok produk");
        }
      }

      const service = await BarangKeluarDetailServices.deleteById({ id });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang Keluar");
      }

      return ResponseResult.successNoContent(
        res,
        "Success delete barang Keluar",
      );
    } catch (error) {
      next(error);
    }
  }
}
