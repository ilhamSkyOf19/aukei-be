import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { KeranjangControllers } from "../controllers/keranjang.controller";
import { RequestUpdateKeranjangType } from "../models/keranjang.model";
import { KeranjangValidations } from "../validations/keranjang.validation";

const keranjangRoute: Router = Router();

// CREATE KERANJANG
keranjangRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  KeranjangControllers.create,
);

// UPDATE KERANJANG
keranjangRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateKeranjangType>(KeranjangValidations.UPDATE),
  KeranjangControllers.update,
);

// FIND KERANJANG BY PELANGGAN
keranjangRoute.get(
  "/pelanggan/:keranjangId",
  authMiddleware,
  validationParams<{ keranjangId: number }>(
    GlobalValidation.PARAMS_KERANJANG_ID,
  ),
  KeranjangControllers.findById,
);

// DELETE KERANJANG BY ID AND PELANGGAN
keranjangRoute.delete(
  "/:id/pelanggan/:pelangganId",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number; pelangganId: number }>(
    KeranjangValidations.PARAMS_ID_AND_PELANGGAN_ID,
  ),
  KeranjangControllers.deleteByIdAndByPelanggan,
);

// DELETE PRODUCT FROM KERANJANG
keranjangRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  KeranjangControllers.deleteProdukInKeranjang,
);

export default keranjangRoute;
