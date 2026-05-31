import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { ProdukControllers } from "../controllers/produk.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { ProdukValidation } from "../validations/produk.validation";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { CreateProdukType, UpdateProdukType } from "../models/produk.model";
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
  "/",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  ProdukControllers.findAll,
);

produkRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(ProdukValidation.PARAMS_ID),
  ProdukControllers.findById,
);

produkRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  upload.single("img"),
  ProdukControllers.create,
);

produkRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(ProdukValidation.PARAMS_ID),
  upload.single("img"),
  ProdukControllers.update,
);

// update is active
produkRoute.patch(
  "/:id/active",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(ProdukValidation.PARAMS_ID),
  ProdukControllers.updateIsActive,
);

produkRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(ProdukValidation.PARAMS_ID),
  ProdukControllers.delete,
);

export default produkRoute;
