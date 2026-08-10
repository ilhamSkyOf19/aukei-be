import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  RETURN_STATUS,
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { CreateReturnRequestType } from "../models/return.model";
import { ReturnValidations } from "../validations/return.validation";
import { ReturnControllers } from "../controllers/return.controller";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";
import { validationParams } from "../middlewares/validationParams.middleware";

const returnRoute: Router = Router();

// pengajuan
returnRoute.post(
  "/pengajuan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{
    id: number;
    keterangan?: string;
  }>(ReturnValidations.PENGAJUAN),
  ReturnControllers.pengajuan,
);

// verifikasi
returnRoute.post(
  "/verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    kodeReferensi: string;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAFT" | "PENDING">;
  }>(ReturnValidations.VERIFIKASI),
  ReturnControllers.verifikasi,
);

returnRoute.post(
  "/cancel-verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    kodeReferensi: string;
  }>(ReturnValidations.KODE_REFERENSI),
  ReturnControllers.cancelVerifikasi,
);

// find all by transaction id
returnRoute.get(
  "/transaction/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    PaginationType & {
      status?: Lowercase<RETURN_STATUS>;
    }
  >(ReturnValidations.QUERY_WITH_STATUS),
  ReturnControllers.findAll,
);

// find by id
returnRoute.get(
  "/:id/return-details",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findAllByReturnTransactionId,
);

// find by id
returnRoute.get(
  "/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findById,
);

// delete by id
returnRoute.delete(
  "/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.delete,
);

// update
returnRoute.put(
  "/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<CreateReturnRequestType>(ReturnValidations.CREATE),
  ReturnControllers.update,
);

// create
returnRoute.post(
  "/",
  authMiddleware,
  validation<CreateReturnRequestType>(ReturnValidations.CREATE),
  ReturnControllers.create,
);

export default returnRoute;
