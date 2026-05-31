import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

import { KategoriProdukController } from "../controllers/kategoriProduk.controller";

import {
  CreateKategoriProdukType,
  UpdateKategoriProdukType,
} from "../models/kategoriProduk.model";

import { KategoriProdukValidations } from "../validations/kategoriProduk.validation";

const kategoriProdukRoute: Router = Router();

// find all
kategoriProdukRoute.get("/", authMiddleware, KategoriProdukController.findAll);

// find by id
kategoriProdukRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(KategoriProdukValidations.PARAMS_ID),
  KategoriProdukController.findById,
);

// create
kategoriProdukRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<CreateKategoriProdukType>(KategoriProdukValidations.CREATE),
  KategoriProdukController.create,
);

// update
kategoriProdukRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(KategoriProdukValidations.PARAMS_ID),
  validation<UpdateKategoriProdukType>(KategoriProdukValidations.UPDATE),
  KategoriProdukController.update,
);

// delete
kategoriProdukRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(KategoriProdukValidations.PARAMS_ID),
  KategoriProdukController.delete,
);

export default kategoriProdukRoute;
