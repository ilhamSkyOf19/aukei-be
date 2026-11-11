import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { ProdukControllers } from "../controllers/produk.controller";

import { RequestUpdateStatusProdukType } from "../models/produk.model";
import { PaginationType } from "../models/pagination.model";

import { ProdukValidation } from "../validations/produk.validation";
import { GlobalValidation } from "../validations/global.validation";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

import { FileService } from "../services/file.service";

const produkRoute: Router = Router();

const upload = FileService.upload({
  pathname: "produk",
  name: "produk",
  allowMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
});

// Mendapatkan pantauan stok produk
produkRoute.get(
  "/pantauan-stok",
  authMiddleware,
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  ProdukControllers.pantauanStok,
);

// Mendapatkan harga modal produk
produkRoute.get(
  "/:id/harga-modal",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.getModalHarga,
);

// Mendapatkan semua produk
produkRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  ProdukControllers.findAll,
);

// Mendapatkan produk untuk pilihan
produkRoute.get(
  "/for-choose",
  authMiddleware,
  validationQuery<{ search: string; kategori?: number }>(
    ProdukValidation.QUERY_SEARCH_AND_KATEGORI,
  ),
  ProdukControllers.findAllForChoose,
);

// Mendapatkan produk untuk pilihan dengan infinite pagination
produkRoute.get(
  "/for-choose-infinity",
  authMiddleware,
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  ProdukControllers.findAllForChooseInfinity,
);

// Mendapatkan produk untuk kasir berdasarkan pelanggan
produkRoute.get(
  "/for-kasir",
  authMiddleware,
  validationQuery<{
    search?: string;
    page?: number;
    kategori?: number;
    pelangganId?: number;
  }>(ProdukValidation.QUERY_FOR_KASIR),
  ProdukControllers.findAllForKasirWithPelanggan,
);

// Mendapatkan produk berdasarkan ID
produkRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.findById,
);

// Generate hash gambar seluruh produk
produkRoute.post(
  "/generate-img-hash",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  ProdukControllers.generateAllImgHash,
);

// Membuat produk
produkRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  upload.single("img"),
  ProdukControllers.create,
);

// Memperbarui harga jual produk
produkRoute.patch(
  "/:id/harga-jual",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ hargaJual: number }>(ProdukValidation.UPDATE_HARGA_JUAL),
  ProdukControllers.updateHargaJual,
);

// Menghapus gambar produk
produkRoute.patch(
  "/:id/img",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.deleteImage,
);

// Memperbarui status aktif produk
produkRoute.patch(
  "/:id/active",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateStatusProdukType>(ProdukValidation.UPDATE_STATUS),
  ProdukControllers.updateIsActive,
);

// Memperbarui data produk
produkRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  upload.single("img"),
  ProdukControllers.update,
);

// Menghapus produk
produkRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.delete,
);

// Memperbarui harga PPN seluruh produk
produkRoute.put(
  "/update-harga-ppn",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  ProdukControllers.updateHargaPpnAllProduk,
);

export default produkRoute;
