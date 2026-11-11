import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  RequestCreateStockOpnameDetailType,
  ResponseStockOpnameDetailType,
  RequestUpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";
import { StockOpnameServices } from "../services/stockOpname.service";
import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { ProdukServices } from "../services/produk.service";
import { StockOpnameDetailServices } from "../services/stockOpnameDetail.service";
import { ResponseProdukType } from "../models/produk.model";

export class StockOpnameDetailControllers {
  // CREATE
  static async create(
    req: Request<{}, {}, RequestCreateStockOpnameDetailType>,
    res: Response<ResponseStructure<ResponseStockOpnameDetailType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const { stockOpnameId, details } = req.body;

      // Validasi stok opname
      const status = await StockOpnameServices.getStatusById(stockOpnameId);

      if (!status) {
        return ResponseResult.error(res, 404, "Stok opname tidak ditemukan");
      }

      if (
        status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail stok opname tidak dapat ditambahkan pada status ini",
        );
      }

      // Validasi detail
      if (!details.length) {
        return ResponseResult.error(
          res,
          400,
          "Detail stok opname tidak boleh kosong",
        );
      }

      const produkIds = details.map((item) => item.produkId);

      // Validasi duplikasi produk dalam request
      const uniqueProdukIds = new Set(produkIds);

      if (uniqueProdukIds.size !== produkIds.length) {
        return ResponseResult.error(
          res,
          400,
          "Terdapat produk duplikat dalam detail stok opname",
          ["duplicate_produk"],
        );
      }

      // Validasi produk yang sudah terdaftar
      const existingProdukIds =
        await StockOpnameDetailServices.findByStockOpnameAndProduks({
          stockOpnameId,
          produkId: produkIds,
        });

      if (existingProdukIds.length > 0) {
        return ResponseResult.error(
          res,
          409,
          "Terdapat produk yang sudah ditambahkan ke stok opname",
          ["duplicate_produk", `${existingProdukIds.join(", ")}`],
        );
      }

      // Ambil data produk
      const produkList: Array<ResponseProdukType | null> = await Promise.all(
        produkIds.map((produkId) =>
          ProdukServices.findById({
            id: produkId,
          }),
        ),
      );

      // Validasi produk yang tidak ditemukan
      const produkTidakDitemukan = produkList
        .map((produk, index) => ({
          produk,
          produkId: produkIds[index],
        }))
        .filter((item) => !item.produk)
        .map((item) => item.produkId);

      if (produkTidakDitemukan.length > 0) {
        return ResponseResult.error(
          res,
          404,
          "Terdapat produk yang tidak ditemukan",
          ["produk_not_found", `${produkTidakDitemukan.join(", ")}`],
        );
      }

      // Siapkan data detail stok opname
      const data = details.map((detail, index) => {
        const produk = produkList[index]!;

        return {
          stockOpnameId,
          produkId: detail.produkId,
          stokFisik: detail.stokFisik,
          jenisPenyesuaian: detail.jenisPenyesuaian,
          keteranganPenyesuaian: detail.keteranganPenyesuaian,
          stokSistem: produk.stok,
          hargaModalSatuan:
            produk.hargaModalRataRata > 0
              ? produk.hargaModalRataRata
              : produk.hargaBeli,
        };
      });

      const service = await StockOpnameDetailServices.createMany({
        req: data,
      });

      return ResponseResult.success<ResponseStockOpnameDetailType[]>(
        service,
        res,
        201,
        "Detail stok opname berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdateStockOpnameDetailType>,
    res: Response<
      ResponseStructure<ResponseStockOpnameDetailType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const { jenisPenyesuaian, keteranganPenyesuaian, produkId, stokFisik } =
        req.body;

      const old = await StockOpnameDetailServices.findById(id);

      if (!old) {
        return ResponseResult.error(
          res,
          404,
          "Detail stok opname tidak ditemukan",
        );
      }

      let stokSistem: number | undefined;
      let hargaModalSatuan: number | undefined;

      // Perbarui data produk jika produk diganti
      if (produkId !== undefined && produkId !== old.produk.id) {
        const produk = await ProdukServices.findById({
          id: produkId,
        });

        if (!produk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        const duplicate =
          await StockOpnameDetailServices.findByStockOpnameAndProduk({
            stockOpnameId: old.stockOpnameId,
            produkId: produk.id,
          });

        if (duplicate) {
          return ResponseResult.error(
            res,
            400,
            "Produk sudah ada dalam stok opname ini",
            ["duplicate_produk"],
          );
        }

        stokSistem = produk.stok;
        hargaModalSatuan = Number(produk.hargaModalRataRata);
      }

      const service = await StockOpnameDetailServices.update({
        id,
        req: {
          keteranganPenyesuaian,
          produkId,
          stokFisik,
          stokSistem,
          hargaModalSatuan,
          jenisPenyesuaian,
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui detail stok opname",
        );
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Detail stok opname berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE DETAIL
  static async deleteStockOpname(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
          status: Lowercase<STATUS_STOCK_OPNAME_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase() as STATUS_STOCK_OPNAME_TYPE;

      const detail = await StockOpnameDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail stok opname tidak ditemukan",
        );
      }

      // Detail tidak dapat dihapus ketika stok opname sedang diajukan
      // atau sudah diverifikasi
      if (
        status === STATUS_STOCK_OPNAME_TYPE.PENDING ||
        status === STATUS_STOCK_OPNAME_TYPE.APPROVED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail stok opname tidak dapat dihapus pada status ini",
        );
      }

      const deleted = await StockOpnameDetailServices.deleteById({
        id,
      });

      if (!deleted) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus detail stok opname",
        );
      }

      return ResponseResult.success(
        null,
        res,
        200,
        "Detail stok opname berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
