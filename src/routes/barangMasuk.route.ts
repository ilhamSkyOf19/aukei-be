import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  RequestCreateBarangMasukType,
  RequestUpdateBarangMasukType,
} from "../models/barangMasuk.model";
import { BarangMasukValidation } from "../validations/barangMasuk.validation";
import { BarangMasukControllers } from "../controllers/barangMasuk.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

const barangMasukRoute: Router = Router();

// CREATE
barangMasukRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateBarangMasukType>(BarangMasukValidation.CREATE),
  BarangMasukControllers.create,
);

// UPDATE
barangMasukRoute.patch(
  "/:id",
  authMiddleware,
  validation<RequestUpdateBarangMasukType>(BarangMasukValidation.UPDATE),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.update,
);

// FIND ALL WITH AUTHOR
barangMasukRoute.get(
  "/author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangMasukControllers.findAllWithAuthor,
);

// FIND ALL BY AUTHOR
barangMasukRoute.get(
  "/by-author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangMasukControllers.findAllByAuthor,
);

// FIND ALL
barangMasukRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangMasukControllers.findAll,
);

// FIND DETAIL
barangMasukRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.findDetail,
);

// POSTED
barangMasukRoute.put(
  "/:id/posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.posted,
);

// CANCEL POSTED
barangMasukRoute.put(
  "/:id/cancel-posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.cancelPosted,
);

// DELETE MANY
barangMasukRoute.delete(
  "/delete-many",
  authMiddleware,
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  BarangMasukControllers.deleteMany,
);

// DELETE
barangMasukRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.delete,
);

export default barangMasukRoute;
