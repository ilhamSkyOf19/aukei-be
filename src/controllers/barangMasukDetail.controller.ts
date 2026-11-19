import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";
import {
  RequestCreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  RequestUpdateBarangMasukDetailType,
  ResponseBarangMasukDaftarProdukWithMetaType,
} from "../models/barangMasukDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";

export class BarangMasukDetailControllers {
  static async findByBarangMasukId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukDaftarProdukWithMetaType | null>,
      { validatedParams: { id: number }; validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const { limit, page, sort, search } = res.locals.validatedQuery;

      const service = await BarangMasukDetailServices.findByBarangMasukId({
        id,
        query: {
          limit,
          page,
          sort,
          search,
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          404,
          "Data barang masuk tidak ditemukan",
        );
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Detail barang masuk berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }
  // ADD PRODUK BARANG MASUK
  static async addBarangMasuk(
    req: Request<{}, {}, RequestCreateBarangMasukDetailType>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { barangMasukId, jumlahBox, produkId, hargaBeli, jumlahStok } =
        req.body;

      // Validasi jumlah box
      if (jumlahBox && jumlahBox <= 0) {
        return ResponseResult.error(res, 400, "Jumlah box harus lebih dari 0", [
          "invalid_jumlah_box",
        ]);
      }

      // Periksa barang masuk
      const statusBarangMasuk =
        await BarangMasukServices.getStatusById(barangMasukId);

      if (!statusBarangMasuk) {
        return ResponseResult.error(
          res,
          404,
          "Data barang masuk tidak ditemukan",
        );
      }

      if (statusBarangMasuk === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Produk tidak dapat ditambahkan karena barang masuk sudah diposting",
        );
      }

      // Cari produk
      const findProduks = await ProdukServices.findManyProdukById(produkId);

      if (!findProduks || !findProduks.length) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      // Tambahkan detail barang masuk
      const service = await BarangMasukDetailServices.addBarangMasuk({
        req: findProduks.map((produk) => ({
          produkId: produk.id,
          jumlahBox,
          barangMasukId,
          hargaBeli: hargaBeli ?? produk.hargaBeli,
          isiPerBox: produk.isiPerBox,
          jumlahStok,
          hargaBeliSebelumnya: produk.hargaBeli,
        })),
      });

      if (!service || service < 1) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menambahkan detail barang masuk",
        );
      }

      // Hitung total nilai barang masuk
      const totalNilai = findProduks.reduce((sum, produk) => {
        const harga = hargaBeli ?? produk.hargaBeli;

        let quantity = 0;

        if (jumlahBox && !jumlahStok) {
          quantity = jumlahBox * produk.isiPerBox;
        }

        if (jumlahStok && !jumlahBox) {
          quantity = jumlahStok;
        }

        return sum + harga * quantity;
      }, 0);

      await BarangMasukServices.incrementTotalNilai({
        id: barangMasukId,
        totalNilai,
      });

      return ResponseResult.success<null>(
        null,
        res,
        201,
        "Detail barang masuk berhasil ditambahkan",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE PRODUK BARANG MASUK
  static async updateBarangMasuk(
    req: Request<{}, {}, RequestUpdateBarangMasukDetailType>,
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

      // Validasi status
      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail barang masuk tidak dapat diubah pada status ini",
        );
      }

      const { jumlahBox, jumlahStok, produkId, hargaBeli } = req.body;

      // Cari detail lama
      const oldDetail = await BarangMasukDetailServices.findById(id);

      if (!oldDetail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang masuk tidak ditemukan",
        );
      }

      // Validasi jumlah box
      if (jumlahBox !== undefined && jumlahBox <= 0) {
        return ResponseResult.error(res, 400, "Jumlah box harus lebih dari 0", [
          "invalid_jumlah_box",
        ]);
      }

      // Cari produk baru jika produk diubah
      let newProductData: {
        hargaBeli: number;
        isiPerBox: number;
        hargaBeliSebelumnya?: number;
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
          hargaBeliSebelumnya: newProduk.hargaBeli,
        };
      }

      // Tentukan data produk akhir
      const finalHargaBeli =
        newProductData?.hargaBeli ?? hargaBeli ?? oldDetail.hargaBeli;

      const finalIsiPerBox = newProductData?.isiPerBox ?? oldDetail.isiPerBox;

      // Jumlah stok lama
      const oldQuantity = oldDetail.jumlahStok;

      let finalQuantity = oldQuantity;

      const quantityData: {
        jumlahBox?: number;
        totalItem?: number;
      } = {};

      // Perbarui jumlah box
      if (jumlahBox !== undefined) {
        finalQuantity = jumlahBox * finalIsiPerBox;

        quantityData.jumlahBox = jumlahBox;
        quantityData.totalItem = finalQuantity;
      }
      // Perbarui jumlah stok
      else if (jumlahStok !== undefined) {
        const oldHasJumlahBox = oldDetail.jumlahBox > 0;

        if (!oldHasJumlahBox) {
          finalQuantity = jumlahStok;

          quantityData.jumlahBox = 0;
          quantityData.totalItem = finalQuantity;
        } else if (jumlahStok % finalIsiPerBox === 0) {
          const newJumlahBox = jumlahStok / finalIsiPerBox;

          finalQuantity = jumlahStok;

          quantityData.jumlahBox = newJumlahBox;
          quantityData.totalItem = finalQuantity;
        } else {
          finalQuantity = jumlahStok;

          quantityData.jumlahBox = 0;
          quantityData.totalItem = finalQuantity;
        }
      }
      // Perbarui total item jika produk berubah dalam mode box
      else if (oldDetail.jumlahBox > 0) {
        finalQuantity = oldDetail.jumlahBox * finalIsiPerBox;
        quantityData.totalItem = finalQuantity;
      }

      // Perbarui data detail barang masuk
      const service = await BarangMasukDetailServices.updateBarangMasuk({
        id,
        req: {
          produkId,
          hargaBeli,
          ...(newProductData && {
            isiPerBox: newProductData.isiPerBox,
            hargaBeliSebelumnya: newProductData.hargaBeli,
          }),
          ...quantityData,
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui detail barang masuk",
        );
      }

      // Hitung ulang total nilai barang masuk
      await BarangMasukServices.recalculateTotalNilai({
        id: service.barangMasukId,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Detail barang masuk berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE PRODUK BARANG MASUK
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

      // Cari detail barang masuk
      const detail = await BarangMasukDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang masuk tidak ditemukan",
        );
      }

      // Validasi status
      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail barang masuk tidak dapat dihapus pada status ini",
        );
      }

      // Hitung nilai detail
      const quantity = detail.jumlahBox * detail.isiPerBox;
      const totalNilai = detail.hargaBeli * quantity;

      // Hapus detail barang masuk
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

      // Kurangi total nilai barang masuk
      await BarangMasukServices.decrementTotalNilai({
        id: detail.barangMasukId,
        totalNilai,
      });

      return ResponseResult.success(
        null,
        res,
        200,
        "Detail barang masuk berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
