import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";
import { PelangganControllers } from "../controllers/pelanggan.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { PelangganValidation } from "../validations/pelanggan.validation";
import { validation } from "../middlewares/validation.middleware";
import {
  CreatePelangganType,
  UpdatePelangganType,
} from "../models/pelanggan.model";

const pelangganRoute: Router = Router();

pelangganRoute.get(
  "/with-riwayat",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  PelangganControllers.findAllWithRiwayat,
);

pelangganRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  PelangganControllers.findAll,
);

pelangganRoute.get(
  "/for-keranjang",
  authMiddleware,
  validationQuery<Pick<PaginationType, "search" | "page">>(
    GlobalValidation.QUERY_SEARCH_AND_PAGE,
  ),
  PelangganControllers.findAllForKeranjang,
);

pelangganRoute.get(
  "/tanpa-nama",
  authMiddleware,
  PelangganControllers.findTanpaNama,
);

pelangganRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  PelangganControllers.findById,
);

pelangganRoute.post(
  "/",
  authMiddleware,
  validation<CreatePelangganType>(PelangganValidation.CREATE),
  PelangganControllers.create,
);

pelangganRoute.patch(
  "/:id/active",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  validation<{ status: boolean }>(PelangganValidation.UPDATE_IS_ACTIVE),
  PelangganControllers.updateIsActive,
);

pelangganRoute.patch(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  validation<UpdatePelangganType>(PelangganValidation.UPDATE),
  PelangganControllers.update,
);

pelangganRoute.delete(
  "/many",
  authMiddleware,
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  PelangganControllers.deleteMany,
);

pelangganRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  PelangganControllers.delete,
);

export default pelangganRoute;
