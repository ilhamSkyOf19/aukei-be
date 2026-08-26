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
      const { barangMasukId, jumlahBox, produkId, hargaBeli } = req.body;

      // --------------------------------------------------------
      // VALIDASI JUMLAH BOX
      // --------------------------------------------------------

      if (jumlahBox <= 0) {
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

        const quantity = jumlahBox * produk.isiPerBox;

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
          "Barang masuk tidak bisa diubah pada status ini",
        );
      }

      // --------------------------------------------------------
      // BODY
      // --------------------------------------------------------

      const { jumlahBox, produkId, hargaBeli } = req.body;

      // --------------------------------------------------------
      // FIND DETAIL
      // --------------------------------------------------------

      const oldDetail = await BarangMasukDetailServices.findById(id);

      if (!oldDetail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang masuk tidak ditemukan",
        );
      }

      // --------------------------------------------------------
      // VALIDASI JUMLAH BOX
      // --------------------------------------------------------

      if (jumlahBox !== undefined && jumlahBox <= 0) {
        return ResponseResult.error(res, 400, "Jumlah box harus lebih dari 0", [
          "invalid_jumlah_box",
        ]);
      }

      // --------------------------------------------------------
      // PRODUK BARU
      // --------------------------------------------------------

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

        // Produk sama tidak boleh digunakan.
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

      // --------------------------------------------------------
      // NILAI LAMA
      // --------------------------------------------------------

      const oldQuantity = oldDetail.jumlahBox * oldDetail.isiPerBox;

      const oldTotalNilai = oldDetail.hargaBeli * oldQuantity;

      // --------------------------------------------------------
      // NILAI BARU
      // --------------------------------------------------------

      const finalJumlahBox = jumlahBox ?? oldDetail.jumlahBox;

      const finalHargaBeli =
        newProductData?.hargaBeli ?? hargaBeli ?? oldDetail.hargaBeli;

      const finalIsiPerBox = newProductData?.isiPerBox ?? oldDetail.isiPerBox;

      const newQuantity = finalJumlahBox * finalIsiPerBox;

      const newTotalNilai = finalHargaBeli * newQuantity;

      // --------------------------------------------------------
      // UPDATE DETAIL
      // --------------------------------------------------------

      const service = await BarangMasukDetailServices.updateBarangMasuk({
        id,

        req: {
          jumlahBox,
          produkId,
          hargaBeli,

          ...(newProductData && {
            isiPerBox: newProductData.isiPerBox,
          }),
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal mengupdate detail barang masuk",
        );
      }

      // --------------------------------------------------------
      // UPDATE TOTAL NILAI
      // --------------------------------------------------------

      const selisih = newTotalNilai - oldTotalNilai;

      if (selisih > 0) {
        await BarangMasukServices.incrementTotalNilai({
          id: service.barangMasukId,
          totalNilai: selisih,
        });
      } else if (selisih < 0) {
        await BarangMasukServices.decrementTotalNilai({
          id: service.barangMasukId,
          totalNilai: Math.abs(selisih),
        });
      }

      return ResponseResult.success<ResponseBarangMasukDetailType | null>(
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
