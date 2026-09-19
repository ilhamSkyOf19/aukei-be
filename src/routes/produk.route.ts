import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { ProdukControllers } from "../controllers/produk.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { ProdukValidation } from "../validations/produk.validation";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { UpdateStatusType } from "../models/produk.model";
import { validation } from "../middlewares/validation.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";
import { FileService } from "../services/file.service";

const produkRoute: Router = Router();

// upload
// inisialisasi file service
const upload = FileService.upload({
  pathname: "produk",
  name: "produk",
  allowMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
});

// find all
produkRoute.get(
  "/pantauan-stok",
  authMiddleware,
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  ProdukControllers.pantauanStok,
);

// get modal harga
produkRoute.get(
  "/:id/harga-modal",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.getModalHarga,
);

// find all
produkRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  ProdukControllers.findAll,
);

// find all for choose
produkRoute.get(
  "/for-choose",
  authMiddleware,
  validationQuery<{ search: string; kategori?: number }>(
    ProdukValidation.QUERY_SEARCH_AND_KATEGORI,
  ),
  ProdukControllers.findAllForChoose,
);

// find all for choose
produkRoute.get(
  "/for-choose-infinity",
  authMiddleware,
  validationQuery<
    PaginationType & {
      kategori?: number;
    }
  >(ProdukValidation.QUERY_WITH_KATEGORI),
  ProdukControllers.findAllForChooseInfinity,
);

// find by pelanggan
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

produkRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.findById,
);

produkRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  upload.single("img"),
  ProdukControllers.create,
);

// update harga jual
produkRoute.patch(
  "/:id/harga-jual",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ hargaJual: number }>(ProdukValidation.UPDATE_HARGA_JUAL),
  ProdukControllers.updateHargaJual,
);

// update harga jual
produkRoute.patch(
  "/:id/img",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.deleteImage,
);

// update is active
produkRoute.patch(
  "/:id/active",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<UpdateStatusType>(ProdukValidation.UPDATE_STATUS),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.updateIsActive,
);

produkRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  upload.single("img"),
  ProdukControllers.update,
);

produkRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ProdukControllers.delete,
);

produkRoute.put(
  "/update-harga-ppn",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  ProdukControllers.updateHargaPpnAllProduk,
);

export default produkRoute;
