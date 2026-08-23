import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { KeranjangControllers } from "../controllers/keranjang.controller";
import {
  CreateKeranjangType,
  UpdateKeranjangType,
} from "../models/keranjang.model";
import { KeranjangValidations } from "../validations/keranjang.validation";

const keranjangRoute: Router = Router();

// create for keranjang
keranjangRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<CreateKeranjangType>(KeranjangValidations.CREATE),
  KeranjangControllers.create,
);

// update for keranjang
keranjangRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<UpdateKeranjangType>(KeranjangValidations.UPDATE),
  KeranjangControllers.update,
);

// find for keranjang by id pelanggan
keranjangRoute.get(
  "/pelanggan/:keranjangId",
  [authMiddleware],
  validationParams<{ keranjangId: number }>(
    GlobalValidation.PARAMS_KERANJANG_ID,
  ),
  KeranjangControllers.findById,
);

// delete by id and pelanggan id
keranjangRoute.delete(
  "/:id/pelanggan/:pelangganId", // revisi pelanggan id
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number; pelangganId: number }>(
    KeranjangValidations.PARAMS_ID_AND_PELANGGAN_ID,
  ),
  KeranjangControllers.deleteByIdAndByPelanggan,
);

// delete by id and pelanggan id
keranjangRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  KeranjangControllers.deleteProdukInKeranjang,
);

// exp
export default keranjangRoute;
