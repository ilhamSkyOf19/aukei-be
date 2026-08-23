"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangMasukDetailControllers = void 0;
const produk_service_1 = require("../services/produk.service");
const response_type_1 = require("../types/response.type");
const barangMasuk_service_1 = require("../services/barangMasuk.service");
const barangMasukDetail_service_1 = require("../services/barangMasukDetail.service");
const constant_types_1 = require("../types/constant.types");
class BarangMasukDetailControllers {
    // add produk masuk
    static async addBarangMasuk(req, res, next) {
        try {
            // get body
            const { barangMasukId, jumlahBox, produkId, hargaBeli } = req.body;
            // get status barang masuk
            const getStatusBarangMasuk = await barangMasuk_service_1.BarangMasukServices.getStatusById(barangMasukId);
            // check status posted
            if (getStatusBarangMasuk === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                return response_type_1.ResponseResult.error(res, 400, "Tidak dapat menambahkan produk pada barang masuk yang sudah diposting");
            }
            // find produks
            const findProduks = await produk_service_1.ProdukServices.findManyProdukById(produkId);
            // check
            if (!findProduks) {
                return response_type_1.ResponseResult.error(res, 400, "Produk tidak ditemukan");
            }
            // create barang masuk detail
            const service = await barangMasukDetail_service_1.BarangMasukDetailServices.addBarangMasuk({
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
                return response_type_1.ResponseResult.error(res, 400, "Gagal membuat barang masuk");
            }
            // get total nilai
            const totalNilai = findProduks.reduce((sum, item) => sum + item.hargaBeli * (jumlahBox * item.isiPerBox), 0);
            // update total nilai barang masuk
            await barangMasuk_service_1.BarangMasukServices.incrementTotalNilai({
                id: barangMasukId,
                totalNilai,
            });
            return response_type_1.ResponseResult.success(null, res, 201, "Success create barang masuk");
            // service
        }
        catch (error) {
            next(error);
        }
    }
    // update produk masuk
    static async updateBarangMasuk(req, res, next) {
        try {
            // get id from params
            const { id, status: statusRaw } = res.locals.validatedParams;
            const status = statusRaw.toUpperCase();
            // check status
            if (status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED ||
                status === constant_types_1.STATUS_INVENTORI_TYPE.PENDING) {
                return response_type_1.ResponseResult.error(res, 400, "Barang keluar tidak bisa diubah");
            }
            // get body
            const { jumlahBox, produkId, hargaBeli } = req.body;
            // find barang masuk detail
            const findBarangMasukDetail = await barangMasukDetail_service_1.BarangMasukDetailServices.findById(id);
            // check
            if (!findBarangMasukDetail) {
                return response_type_1.ResponseResult.error(res, 400, "Barang Masuk tidak ditemukan");
            }
            let dataProdukNew = null;
            // check produk id
            if (produkId) {
                // find produk id rquest
                const findProduks = await produk_service_1.ProdukServices.findById({ id: produkId });
                // check
                if (!findProduks) {
                    return response_type_1.ResponseResult.error(res, 400, "Produk tidak ditemukan");
                }
                // check same produk id
                if (findBarangMasukDetail.produk.id === produkId) {
                    return response_type_1.ResponseResult.error(res, 400, "Produk tidak boleh sama", [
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
            let jumlahStok = undefined;
            // check jumlah box
            if (jumlahBox) {
                // check same jumlah box
                if (findBarangMasukDetail.jumlahBox === jumlahBox) {
                    return response_type_1.ResponseResult.error(res, 400, "Jumlah box tidak boleh sama", [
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
            const service = await barangMasukDetail_service_1.BarangMasukDetailServices.updateBarangMasuk({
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
                return response_type_1.ResponseResult.error(res, 400, "Gagal membuat barang masuk");
            }
            // total nilai old
            const totalNilaiOld = findBarangMasukDetail.produk.hargaBeli *
                (findBarangMasukDetail.jumlahBox *
                    findBarangMasukDetail.produk.isiPerBox);
            // total nilai new
            const totalNilaiNew = service.produk.hargaBeli *
                (service.jumlahBox * service.produk.isiPerBox);
            // selisih
            const selisih = Math.abs(totalNilaiNew - totalNilaiOld);
            // compare jumlah box old and new
            if (totalNilaiNew < totalNilaiOld) {
                await barangMasuk_service_1.BarangMasukServices.decrementTotalNilai({
                    id: service.barangMasukId,
                    totalNilai: selisih,
                });
            }
            else if (totalNilaiNew > totalNilaiOld) {
                await barangMasuk_service_1.BarangMasukServices.incrementTotalNilai({
                    id: service.barangMasukId,
                    totalNilai: selisih,
                });
            }
            return response_type_1.ResponseResult.success(service, res, 201, "Success create barang masuk");
            // service
        }
        catch (error) {
            next(error);
        }
    }
    // delete produk masuk
    static async deleteBarangMasuk(_req, res, next) {
        try {
            // get id from params
            const { id, status: statusRaw } = res.locals.validatedParams;
            const status = statusRaw.toUpperCase();
            // find barang masuk by id
            const findBarangMasukDetail = await barangMasukDetail_service_1.BarangMasukDetailServices.findById(id);
            // check
            if (!findBarangMasukDetail) {
                return response_type_1.ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
            }
            // check status
            if (status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED ||
                status === constant_types_1.STATUS_INVENTORI_TYPE.PENDING) {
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
                return response_type_1.ResponseResult.error(res, 400, "Barang masuk tidak dapat dihapus");
            }
            const service = await barangMasukDetail_service_1.BarangMasukDetailServices.deleteById({ id });
            // check
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
            }
            // get total nilai
            const totalNilai = findBarangMasukDetail.produk.hargaBeli *
                (findBarangMasukDetail.jumlahBox *
                    findBarangMasukDetail.produk.isiPerBox);
            // decrement total nilai
            await barangMasuk_service_1.BarangMasukServices.decrementTotalNilai({
                id: findBarangMasukDetail.barangMasukId,
                totalNilai: totalNilai,
            });
            return response_type_1.ResponseResult.success(null, res, 200, "Success delete barang masuk");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.BarangMasukDetailControllers = BarangMasukDetailControllers;
