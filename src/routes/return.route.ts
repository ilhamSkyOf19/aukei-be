import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { CreateReturnRequestType } from "../models/return.model";
import { ReturnValidations } from "../validations/return.validation";
import { ReturnControllers } from "../controllers/return.controller";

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
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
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

// create
returnRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<CreateReturnRequestType>(ReturnValidations.CREATE),
  ReturnControllers.create,
);

export default returnRoute;
