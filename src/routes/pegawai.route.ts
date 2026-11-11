import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";
import { PegawaiControllers } from "../controllers/pegawai.controller";
import { validation } from "../middlewares/validation.middleware";
import {
  RequestCreatePegawaiType,
  RequestUpdatePegawaiType,
} from "../models/pegawai.model";
import { PegawaiValidations } from "../validations/pegawai.validation";
import { validationParams } from "../middlewares/validationParams.middleware";

const pegawaiRoute: Router = Router();

// FIND ALL
pegawaiRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  PegawaiControllers.findAll,
);

// CREATE
pegawaiRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<RequestCreatePegawaiType>(PegawaiValidations.CREATE),
  PegawaiControllers.create,
);

// UPDATE ACTIVE STATUS
pegawaiRoute.patch(
  "/:id/active",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ status: boolean }>(PegawaiValidations.UPDATE_IS_ACTIVE),
  PegawaiControllers.updateIsActive,
);

// UPDATE
pegawaiRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdatePegawaiType>(PegawaiValidations.UPDATE),
  PegawaiControllers.update,
);

// DELETE MANY
pegawaiRoute.delete(
  "/delete-many",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  PegawaiControllers.deleteMany,
);

// DELETE
pegawaiRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  PegawaiControllers.delete,
);

export default pegawaiRoute;
