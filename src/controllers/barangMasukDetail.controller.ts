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
  // add produk masuk
  static async addBarangMasuk(
    req: Request<{}, {}, CreateBarangMasukDetailType>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { barangMasukId, jumlahBox, produkId, hargaBeli } = req.body;

      // get status barang masuk
      const getStatusBarangMasuk =
        await BarangMasukServices.getStatusById(barangMasukId);

      // check status posted
      if (getStatusBarangMasuk === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada barang masuk yang sudah diposting",
        );
      }

      // find produks
      const findProduks = await ProdukServices.findManyProdukById(produkId);

      // check
      if (!findProduks) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // create barang masuk detail
      const service = await BarangMasukDetailServices.addBarangMasuk({
        req: findProduks.map((produk) => ({
          produkId: produk.id,
          jumlahBox,
          barangMasukId,
          hargaBeli: hargaBeli ?? produk.hargaBeli,
          isiPerBox: produk.isiPerBox,
        })),
      });

      // check
      if (!service || service < 1) {
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");
      }

      // get total nilai
      const totalNilai = findProduks.reduce(
        (sum, item) => sum + item.hargaBeli * (jumlahBox * item.isiPerBox),
        0,
      );

      // update total nilai barang masuk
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
      // get id from params
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase();

      // check status
      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Barang keluar tidak bisa diubah",
        );
      }

      // get body
      const { jumlahBox, produkId, hargaBeli } = req.body;

      // find barang masuk detail
      const findBarangMasukDetail =
        await BarangMasukDetailServices.findById(id);

      // check
      if (!findBarangMasukDetail) {
        return ResponseResult.error(res, 400, "Barang Masuk tidak ditemukan");
      }

      let dataProdukNew: { hargaBeli: number; isiPerBox: number } | null = null;

      // check produk id
      if (produkId) {
        // find produk id rquest
        const findProduks = await ProdukServices.findById({ id: produkId });

        // check
        if (!findProduks) {
          return ResponseResult.error(res, 400, "Produk tidak ditemukan");
        }

        // check same produk id
        if (findBarangMasukDetail.produk.id === produkId) {
          return ResponseResult.error(res, 400, "Produk tidak boleh sama", [
            "same_produk",
          ]);
        }

        // set data produk new
        dataProdukNew = {
          hargaBeli: hargaBeli ?? findProduks.hargaBeli,
          isiPerBox: findProduks.isiPerBox,
        };

        // // check status
        // if (status === STATUS_INVENTORI_TYPE.POSTED) {
        //   // get final stok old
        //   const getFinalStokOld: number =
        //     findBarangMasukDetail.produk.isiPerBox *
        //     findBarangMasukDetail.jumlahBox;

        //   // decrement stok produk old
        //   const decrementStokProdukOld = await ProdukServices.decrementStok({
        //     id: findBarangMasukDetail.produk.id,
        //     stok: getFinalStokOld,
        //   });

        //   // check
        //   if (!decrementStokProdukOld) {
        //     return ResponseResult.error(
        //       res,
        //       400,
        //       "Gagal mengupdate stok produk",
        //     );
        //   }

        //   // get final stok new
        //   const getFinalStokNew: number =
        //     findProduks.isiPerBox *
        //     (jumlahBox ? jumlahBox : findBarangMasukDetail.jumlahBox);

        //   // increment stok produk new
        //   const incrementStokProdukNew = await ProdukServices.incrementStok({
        //     id: findProduks.id,
        //     stok: getFinalStokNew,
        //   });

        //   // check
        //   if (!incrementStokProdukNew) {
        //     return ResponseResult.error(
        //       res,
        //       400,
        //       "Gagal mengupdate stok produk",
        //     );
        //   }
        // }
      }

      let jumlahStok: number | undefined = undefined;

      // check jumlah box
      if (jumlahBox) {
        // check same jumlah box
        if (findBarangMasukDetail.jumlahBox === jumlahBox) {
          return ResponseResult.error(res, 400, "Jumlah box tidak boleh sama", [
            "same_jumlah_box",
          ]);
        }

        // set jumlah stok
        jumlahStok = jumlahBox * findBarangMasukDetail.produk.isiPerBox;
      }

      //   // check status
      //   // if (status === STATUS_INVENTORI_TYPE.POSTED) {
      //   //   // get final stok old
      //   //   const getFinalStokOld: number =
      //   //     findBarangMasukDetail.produk.isiPerBox *
      //   //     findBarangMasukDetail.jumlahBox;

      //   //   // decrement stok produk old
      //   //   const decrementStokProdukOld = await ProdukServices.decrementStok({
      //   //     id: findBarangMasukDetail.produk.id,
      //   //     stok: getFinalStokOld,
      //   //   });

      //   //   // check
      //   //   if (!decrementStokProdukOld) {
      //   //     return ResponseResult.error(
      //   //       res,
      //   //       400,
      //   //       "Gagal mengupdate stok produk",
      //   //     );
      //   //   }

      //   //   // get final stok new
      //   //   const getFinalStokNew: number =
      //   //     findBarangMasukDetail.produk.isiPerBox * jumlahBox;

      //   //   // increment stok produk new
      //   //   const incrementStokProdukNew = await ProdukServices.incrementStok({
      //   //     id: findBarangMasukDetail.produk.id,
      //   //     stok: getFinalStokNew,
      //   //   });

      //   //   // check
      //   //   if (!incrementStokProdukNew) {
      //   //     return ResponseResult.error(
      //   //       res,
      //   //       400,
      //   //       "Gagal mengupdate stok produk",
      //   //     );
      //   //   }
      //   // }
      // }

      // if (hargaBeli) {
      //   if (findBarangMasukDetail.produk.hargaBeli === hargaBeli) {
      //     return ResponseResult.error(res, 400, "Harga tidak boleh sama", [
      //       "same_harga_beli",
      //     ]);
      //   }
      // }

      // get jumlah stok if

      // update barang masuk detail
      const service = await BarangMasukDetailServices.updateBarangMasuk({
        id,
        req: {
          jumlahStok,
          jumlahBox,
          hargaBeli,
          produkId,
          ...(dataProdukNew && dataProdukNew),
        },
      });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");
      }

      // total nilai old
      const totalNilaiOld =
        findBarangMasukDetail.produk.hargaBeli *
        (findBarangMasukDetail.jumlahBox *
          findBarangMasukDetail.produk.isiPerBox);

      // total nilai new
      const totalNilaiNew =
        service.produk.hargaBeli *
        (service.jumlahBox * service.produk.isiPerBox);

      // selisih
      const selisih = Math.abs(totalNilaiNew - totalNilaiOld);

      // compare jumlah box old and new
      if (totalNilaiNew < totalNilaiOld) {
        await BarangMasukServices.decrementTotalNilai({
          id: service.barangMasukId,
          totalNilai: selisih,
        });
      } else if (totalNilaiNew > totalNilaiOld) {
        await BarangMasukServices.incrementTotalNilai({
          id: service.barangMasukId,
          totalNilai: selisih,
        });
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
      // get id from params
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase();

      // find barang masuk by id
      const findBarangMasukDetail =
        await BarangMasukDetailServices.findById(id);

      // check
      if (!findBarangMasukDetail) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

      // check status
      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        // get stok
        // const stok: number =
        //   findBarangMasukDetail.produk.isiPerBox *
        //   findBarangMasukDetail.jumlahBox;

        // // decrement stok produk
        // const decrementStok = await ProdukServices.decrementStok({
        //   id: findBarangMasukDetail.produk.id,
        //   stok,
        // });

        // // check decrement stok
        // if (!decrementStok) {
        //   return ResponseResult.error(res, 400, "Gagal mengupdate stok produk");
        // }

        return ResponseResult.error(
          res,
          400,
          "Barang masuk tidak dapat dihapus",
        );
      }

      const service = await BarangMasukDetailServices.deleteById({ id });

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
      }

      // get total nilai
      const totalNilai =
        findBarangMasukDetail.produk.hargaBeli *
        (findBarangMasukDetail.jumlahBox *
          findBarangMasukDetail.produk.isiPerBox);

      // decrement total nilai
      await BarangMasukServices.decrementTotalNilai({
        id: findBarangMasukDetail.barangMasukId,
        totalNilai: totalNilai,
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
