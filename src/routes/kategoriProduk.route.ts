import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { KategoriProdukController } from "../controllers/kategoriProduk.controller";
import {
  RequestCreateKategoriProdukType,
  RequestUpdateKategoriProdukType,
} from "../models/kategoriProduk.model";
import { KategoriProdukValidations } from "../validations/kategoriProduk.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

const kategoriProdukRoute: Router = Router();

// FIND ALL
kategoriProdukRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  KategoriProdukController.findAll,
);

// FIND FOR CHOOSE
kategoriProdukRoute.get(
  "/for-choose",
  authMiddleware,
  KategoriProdukController.forChoose,
);

// FIND BY ID
kategoriProdukRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  KategoriProdukController.findById,
);

// CREATE
kategoriProdukRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<RequestCreateKategoriProdukType>(KategoriProdukValidations.CREATE),
  KategoriProdukController.create,
);

// UPDATE
kategoriProdukRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateKategoriProdukType>(KategoriProdukValidations.UPDATE),
  KategoriProdukController.update,
);

// DELETE
kategoriProdukRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  KategoriProdukController.delete,
);

export default kategoriProdukRoute;
