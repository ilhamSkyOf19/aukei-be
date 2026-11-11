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
  RequestCreatePelangganType,
  RequestUpdatePelangganType,
} from "../models/pelanggan.model";

const pelangganRoute: Router = Router();

// FIND ALL WITH RIWAYAT
pelangganRoute.get(
  "/with-riwayat",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  PelangganControllers.findAllWithRiwayat,
);

// FIND ALL
pelangganRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  PelangganControllers.findAll,
);

// FIND ALL FOR KERANJANG
pelangganRoute.get(
  "/for-keranjang",
  authMiddleware,
  validationQuery<Pick<PaginationType, "search" | "page">>(
    GlobalValidation.QUERY_SEARCH_AND_PAGE,
  ),
  PelangganControllers.findAllForKeranjang,
);

// FIND WITHOUT NAME
pelangganRoute.get(
  "/tanpa-nama",
  authMiddleware,
  PelangganControllers.findTanpaNama,
);

// FIND BY ID
pelangganRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  PelangganControllers.findById,
);

// CREATE
pelangganRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreatePelangganType>(PelangganValidation.CREATE),
  PelangganControllers.create,
);

// UPDATE ACTIVE STATUS
pelangganRoute.patch(
  "/:id/active",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  validation<{ status: boolean }>(PelangganValidation.UPDATE_IS_ACTIVE),
  PelangganControllers.updateIsActive,
);

// UPDATE
pelangganRoute.patch(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  validation<RequestUpdatePelangganType>(PelangganValidation.UPDATE),
  PelangganControllers.update,
);

// DELETE MANY
pelangganRoute.delete(
  "/many",
  authMiddleware,
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  PelangganControllers.deleteMany,
);

// DELETE
pelangganRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(PelangganValidation.PARAMS_ID),
  PelangganControllers.delete,
);

export default pelangganRoute;
