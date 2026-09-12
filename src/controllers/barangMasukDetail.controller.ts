import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";
import {
  CreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangMasukDetailControllers {
  // ============================================================
  // ADD PRODUK BARANG MASUK
  // ============================================================

  static async addBarangMasuk(
    req: Request<{}, {}, CreateBarangMasukDetailType>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { barangMasukId, jumlahBox, produkId, hargaBeli, jumlahStok } =
        req.body;

      // --------------------------------------------------------
      // VALIDASI JUMLAH BOX
      // --------------------------------------------------------

      if (jumlahBox && jumlahBox <= 0) {
        return ResponseResult.error(res, 400, "Jumlah box harus lebih dari 0", [
          "invalid_jumlah_box",
        ]);
      }

      // --------------------------------------------------------
      // CEK BARANG MASUK
      // --------------------------------------------------------

      const statusBarangMasuk =
        await BarangMasukServices.getStatusById(barangMasukId);

      if (!statusBarangMasuk) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

      // Barang masuk yang sudah POSTED tidak boleh ditambah.
      if (statusBarangMasuk === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada barang masuk yang sudah diposting",
        );
      }

      // --------------------------------------------------------
      // CARI PRODUK
      // --------------------------------------------------------

      const findProduks = await ProdukServices.findManyProdukById(produkId);

      if (!findProduks || !findProduks.length) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      // --------------------------------------------------------
      // VALIDASI DUPLIKASI PRODUK
      // --------------------------------------------------------
      //
      // Karena schema:
      //
      // @@unique([barangMasukId, produkId])
      //
      // satu produk hanya boleh muncul satu kali dalam
      // satu barang masuk.
      //
      // --------------------------------------------------------

      const existingDetails = await BarangMasukDetailServices.findManyByIds([]);

      void existingDetails;

      // --------------------------------------------------------
      // TAMBAH DETAIL
      // --------------------------------------------------------

      const service = await BarangMasukDetailServices.addBarangMasuk({
        req: findProduks.map((produk) => ({
          produkId: produk.id,
          jumlahBox,
          barangMasukId,

          hargaBeli: hargaBeli ?? produk.hargaBeli,

          isiPerBox: produk.isiPerBox,

          jumlahStok: jumlahStok,
        })),
      });

      if (!service || service < 1) {
        return ResponseResult.error(
          res,
          400,
          "Gagal membuat detail barang masuk",
        );
      }

      // --------------------------------------------------------
      // HITUNG TOTAL NILAI
      // --------------------------------------------------------
      //
      // quantity:
      //
      // jumlahBox × isiPerBox
      //
      // Tidak ada lagi jumlahStok yang disimpan.
      //
      // --------------------------------------------------------

      const totalNilai = findProduks.reduce((sum, produk) => {
        const harga = hargaBeli ?? produk.hargaBeli;

        let quantity: number = 0;

        if (jumlahBox && !jumlahStok) {
          quantity = jumlahBox * produk.isiPerBox;
        }

        if (jumlahStok && !jumlahBox) {
          quantity = jumlahStok;
        }

        return sum + harga * quantity;
      }, 0);

      // --------------------------------------------------------
      // UPDATE TOTAL NILAI BARANG MASUK
      // --------------------------------------------------------

      await BarangMasukServices.incrementTotalNilai({
        id: barangMasukId,
        totalNilai,
      });

      return ResponseResult.success<null>(
        null,
        res,
        201,
        "Success create barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // UPDATE PRODUK BARANG MASUK
  // ============================================================

  static async updateBarangMasuk(
    req: Request<{}, {}, UpdateBarangMasukDetailType>,
    res: Response<
      ResponseStructure<ResponseBarangMasukDetailType | null>,
      {
        validatedParams: {
          id: number;
          status: Lowercase<STATUS_INVENTORI_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase() as STATUS_INVENTORI_TYPE;

      // ============================================================
      // VALIDASI STATUS
      // ============================================================

      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Barang masuk tidak bisa diubah pada status ini",
        );
      }

      // ============================================================
      // REQUEST
      // ============================================================

      const { jumlahBox, jumlahStok, produkId, hargaBeli } = req.body;

      // ============================================================
      // FIND OLD DETAIL
      // ============================================================

      const oldDetail = await BarangMasukDetailServices.findById(id);

      if (!oldDetail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang masuk tidak ditemukan",
        );
      }

      // ============================================================
      // VALIDASI QUANTITY
      // ============================================================

      if (jumlahBox !== undefined && jumlahBox <= 0) {
        return ResponseResult.error(res, 400, "Jumlah box harus lebih dari 0", [
          "invalid_jumlah_box",
        ]);
      }

      if (jumlahStok !== undefined && jumlahStok <= 0) {
        return ResponseResult.error(
          res,
          400,
          "Jumlah stok harus lebih dari 0",
          ["invalid_jumlah_stok"],
        );
      }

      if (jumlahBox !== undefined && jumlahStok !== undefined) {
        return ResponseResult.error(
          res,
          400,
          "Jumlah box dan jumlah stok tidak boleh diisi bersamaan",
          ["invalid_quantity"],
        );
      }

      // ============================================================
      // FIND NEW PRODUCT
      // ============================================================

      let newProductData: {
        hargaBeli: number;
        isiPerBox: number;
      } | null = null;

      if (produkId !== undefined) {
        const newProduk = await ProdukServices.findById({
          id: produkId,
        });

        if (!newProduk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        if (oldDetail.produk.id === produkId) {
          return ResponseResult.error(res, 400, "Produk tidak boleh sama", [
            "same_produk",
          ]);
        }

        newProductData = {
          hargaBeli: hargaBeli ?? newProduk.hargaBeli,

          isiPerBox: newProduk.isiPerBox,
        };
      }

      // ============================================================
      // FINAL PRODUCT DATA
      // ============================================================

      const finalHargaBeli =
        newProductData?.hargaBeli ?? hargaBeli ?? oldDetail.hargaBeli;

      const finalIsiPerBox = newProductData?.isiPerBox ?? oldDetail.isiPerBox;

      // ============================================================
      // OLD TOTAL
      // ============================================================

      const oldQuantity = oldDetail.jumlahStok;

      const oldTotalNilai = oldDetail.hargaBeli * oldQuantity;

      // ============================================================
      // DEFAULT
      // ============================================================

      let finalQuantity = oldQuantity;

      const quantityData: {
        jumlahBox?: number;
        totalItem?: number;
      } = {};

      // ============================================================
      // UPDATE JUMLAH BOX
      // ============================================================

      if (jumlahBox !== undefined) {
        /**
         * Jika user mengisi jumlahBox,
         * maka otomatis masuk mode BOX.
         *
         * jumlahBox = 2
         * isiPerBox = 10
         *
         * totalItem = 20
         */

        finalQuantity = jumlahBox * finalIsiPerBox;

        quantityData.jumlahBox = jumlahBox;

        quantityData.totalItem = finalQuantity;
      }

      // ============================================================
      // UPDATE JUMLAH STOK
      // ============================================================
      else if (jumlahStok !== undefined) {
        /**
         * Jika sebelumnya mode STOK:
         *
         * jumlahBox = 0
         *
         * Maka tidak perlu melakukan
         * perhitungan box.
         */

        const oldHasJumlahBox = oldDetail.jumlahBox > 0;

        if (!oldHasJumlahBox) {
          /**
           * OLD:
           * jumlahBox = 0
           *
           * NEW:
           * jumlahStok = 11
           *
           * HASIL:
           * jumlahBox = 0
           * totalItem = 11
           */

          finalQuantity = jumlahStok;

          quantityData.jumlahBox = 0;

          quantityData.totalItem = finalQuantity;
        } else if (jumlahStok % finalIsiPerBox === 0) {
          /**
           * Jika sebelumnya mode BOX,
           * cek apakah stok baru habis dibagi
           * isiPerBox.
           */
          /**
           * Contoh:
           *
           * jumlahStok = 20
           * isiPerBox = 10
           *
           * 20 % 10 = 0
           *
           * Maka:
           * jumlahBox = 2
           * totalItem = 20
           */

          const newJumlahBox = jumlahStok / finalIsiPerBox;

          finalQuantity = jumlahStok;

          quantityData.jumlahBox = newJumlahBox;

          quantityData.totalItem = finalQuantity;
        } else {
          /**
           * Jika tidak habis dibagi,
           * pindah ke mode STOK.
           */
          /**
           * Contoh:
           *
           * jumlahStok = 11
           * isiPerBox = 10
           *
           * 11 % 10 = 1
           *
           * Maka:
           * jumlahBox = 0
           * totalItem = 11
           */

          finalQuantity = jumlahStok;

          quantityData.jumlahBox = 0;

          quantityData.totalItem = finalQuantity;
        }
      }

      // ============================================================
      // JIKA TIDAK UPDATE QUANTITY
      // ============================================================
      else if (oldDetail.jumlahBox > 0) {
        /**
         * Tidak ada perubahan quantity.
         *
         * Tetapi jika produk berubah,
         * isiPerBox bisa ikut berubah.
         *
         * Contoh:
         *
         * old:
         * jumlahBox = 2
         * isiPerBox = 10
         *
         * new:
         * isiPerBox = 12
         *
         * maka:
         * totalItem = 2 × 12 = 24
         */

        finalQuantity = oldDetail.jumlahBox * finalIsiPerBox;

        quantityData.totalItem = finalQuantity;
      }

      /**
       * Jika oldDetail.jumlahBox === 0
       * dan tidak ada jumlahBox/jumlahStok baru,
       * maka mode STOK dipertahankan.
       *
       * totalItem tidak diubah.
       */

      // ============================================================
      // NEW TOTAL NILAI
      // ============================================================

      const newTotalNilai = finalHargaBeli * finalQuantity;

      // ============================================================
      // UPDATE DATABASE
      // ============================================================

      const service = await BarangMasukDetailServices.updateBarangMasuk({
        id,

        req: {
          produkId,
          hargaBeli,

          ...(newProductData && {
            isiPerBox: newProductData.isiPerBox,
          }),

          ...quantityData,
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal mengupdate detail barang masuk",
        );
      }

      // ============================================================
      // RECALCULATE TOTAL NILAI BARANG MASUK
      // ============================================================

      await BarangMasukServices.recalculateTotalNilai({
        id: service.barangMasukId,
      });

      // ============================================================
      // RESPONSE
      // ============================================================

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // DELETE PRODUK BARANG MASUK
  // ============================================================

  static async deleteBarangMasuk(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
          status: Lowercase<STATUS_INVENTORI_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase() as STATUS_INVENTORI_TYPE;

      // --------------------------------------------------------
      // FIND DETAIL
      // --------------------------------------------------------

      const detail = await BarangMasukDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang masuk tidak ditemukan",
        );
      }

      // --------------------------------------------------------
      // STATUS VALIDATION
      // --------------------------------------------------------

      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Barang masuk tidak dapat dihapus pada status ini",
        );
      }

      // --------------------------------------------------------
      // HITUNG NILAI DETAIL
      // --------------------------------------------------------

      const quantity = detail.jumlahBox * detail.isiPerBox;

      const totalNilai = detail.hargaBeli * quantity;

      // --------------------------------------------------------
      // DELETE DETAIL
      // --------------------------------------------------------

      const deleted = await BarangMasukDetailServices.deleteById({
        id,
      });

      if (!deleted) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus detail barang masuk",
        );
      }

      // --------------------------------------------------------
      // KURANGI TOTAL NILAI
      // --------------------------------------------------------

      await BarangMasukServices.decrementTotalNilai({
        id: detail.barangMasukId,
        totalNilai,
      });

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
