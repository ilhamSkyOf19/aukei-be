import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";

import { RETURN_STATUS, ROLE_INTERNAL_TYPE } from "../types/constant.types";

import { ReturnValidations } from "../validations/return.validation";
import { ReturnControllers } from "../controllers/return.controller";
import {
  AddReturnDetailByIdRequestType,
  AddReturnDetailRequestType,
  DeleteReturnDetailParamsType,
  UpdateReturnDetailParamsType,
  UpdateReturnDetailRequestType,
} from "../models/return.model";
import { GlobalValidation } from "../validations/global.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";

const returnRoute: Router = Router();

/**
 * ============================================================
 * ADD RETURN DETAIL
 * ============================================================
 *
 * POST /return/detail
 *
 * Menambahkan produk ke ReturnTransaction.
 *
 * Jika ReturnTransaction belum ada:
 * → create container
 *
 * Jika sudah ada:
 * → gunakan container yang sudah ada
 *
 * Kemudian:
 * → create ReturnDetail
 */
returnRoute.post(
  "/detail",
  authMiddleware,
  validation<AddReturnDetailRequestType>(ReturnValidations.ADD_RETURN_DETAIL),
  ReturnControllers.addReturnDetail,
);

returnRoute.post(
  "/by-id/detail",
  authMiddleware,
  validation<AddReturnDetailByIdRequestType>(
    ReturnValidations.ADD_RETURN_DETAIL_BY_ID,
  ),
  ReturnControllers.addReturnDetailById,
);

/**
 * ============================================================
 * DELETE RETURN DETAIL
 * ============================================================
 *
 * DELETE /return/:returnTransactionId/detail/:returnDetailId
 *
 * Hanya menghapus ReturnDetail.
 *
 * ReturnTransaction tidak dihapus.
 */
returnRoute.delete(
  "/:returnTransactionId/detail/:returnDetailId",
  authMiddleware,
  validationParams<DeleteReturnDetailParamsType>(
    ReturnValidations.DELETE_RETURN_DETAIL,
  ),
  ReturnControllers.deleteReturnDetail,
);

returnRoute.put(
  "/:returnTransactionId/detail/:returnDetailId",
  authMiddleware,
  validationParams<UpdateReturnDetailParamsType>(
    ReturnValidations.UPDATE_RETURN_DETAIL_PARAMS,
  ),
  validation<UpdateReturnDetailRequestType>(
    ReturnValidations.UPDATE_RETURN_DETAIL,
  ),
  ReturnControllers.updateReturnDetail,
);

returnRoute.get(
  "/draft/transaction/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findStatusDraftByTransactionId,
);

returnRoute.get(
  "/:id/details",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findReturnDetails,
);

// Ajukan return dari DRAFT → PENDING
returnRoute.patch(
  "/pengajuan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{ id: number; keterangan?: string }>(ReturnValidations.PENGAJUAN),
  ReturnControllers.pengajuan,
);

// posted
returnRoute.patch(
  "/posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    kodeReferensi: string;
  }>(ReturnValidations.POSTED),
  ReturnControllers.posted,
);

// verifikasi
returnRoute.patch(
  "/verifikasi",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{
    kodeReferensi: string;
    status: Extract<RETURN_STATUS, "APPROVED" | "REJECTED">;
    keterangan?: string;
  }>(ReturnValidations.VERIFIKASI),
  ReturnControllers.verifikasi,
);

// find all
returnRoute.get(
  "/transaction/:id",
  authMiddleware,
  validationQuery<PaginationType & { status?: Lowercase<RETURN_STATUS> }>(
    ReturnValidations.QUERY,
  ),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findAll,
);

// find all
returnRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findById,
);

// delete
returnRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.deleteReturnTransaction,
);

export default returnRoute;
