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

const produkRoute: Router = Router();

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
  validation<CreateProdukType>(ProdukValidation.CREATE),
  ProdukControllers.create,
);

produkRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(ProdukValidation.PARAMS_ID),
  validation<UpdateProdukType>(ProdukValidation.UPDATE),
  ProdukControllers.update,
);

produkRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(ProdukValidation.PARAMS_ID),
  ProdukControllers.delete,
);

export default produkRoute;
