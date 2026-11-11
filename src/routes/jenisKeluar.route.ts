import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import {
  RequestCreateJenisKeluarType,
  RequestUpdateJenisKeluarType,
} from "../models/jenisKeluar.model";
import { JenisKeluarControllers } from "../controllers/jenisKeluar.controller";
import { JenisKeluarValidation } from "../validations/jenisKeluar.validation";
import { GlobalValidation } from "../validations/global.validation";

const jenisKeluarRoute: Router = Router();

// FIND BY ID
jenisKeluarRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  JenisKeluarControllers.findById,
);

// FIND ALL
jenisKeluarRoute.get("/", authMiddleware, JenisKeluarControllers.findAll);

// CREATE
jenisKeluarRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<RequestCreateJenisKeluarType>(JenisKeluarValidation.CREATE),
  JenisKeluarControllers.create,
);

// UPDATE
jenisKeluarRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateJenisKeluarType>(JenisKeluarValidation.UPDATE),
  JenisKeluarControllers.update,
);

// DELETE
jenisKeluarRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  JenisKeluarControllers.delete,
);

export default jenisKeluarRoute;
