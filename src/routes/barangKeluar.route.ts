import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  RequestCreateBarangKeluarType,
  RequestUpdateBarangKeluarType,
} from "../models/barangKeluar.model";
import { BarangKeluarValidation } from "../validations/barangKeluar.validation";
import { BarangKeluarControllers } from "../controllers/barangKeluar.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

const barangKeluarRoute: Router = Router();

// CREATE
barangKeluarRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateBarangKeluarType>(BarangKeluarValidation.CREATE),
  BarangKeluarControllers.create,
);

// UPDATE
barangKeluarRoute.patch(
  "/:id",
  authMiddleware,
  validation<RequestUpdateBarangKeluarType>(BarangKeluarValidation.UPDATE),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.update,
);

// FIND ALL WITH AUTHOR
barangKeluarRoute.get(
  "/author",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangKeluarControllers.findAllWithAuthor,
);

// FIND ALL BY AUTHOR
barangKeluarRoute.get(
  "/by-author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangKeluarControllers.findAllByAuthor,
);

// FIND ALL
barangKeluarRoute.get(
  "/",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangKeluarControllers.findAll,
);

// FIND DETAIL
barangKeluarRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.findDetail,
);

// POSTED
barangKeluarRoute.put(
  "/:id/posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.posted,
);

// CANCEL POSTED
barangKeluarRoute.put(
  "/:id/cancel-posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.cancelPosted,
);

// DELETE MANY
barangKeluarRoute.delete(
  "/delete-many",
  authMiddleware,
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  BarangKeluarControllers.deleteMany,
);

// DELETE
barangKeluarRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.delete,
);

export default barangKeluarRoute;
