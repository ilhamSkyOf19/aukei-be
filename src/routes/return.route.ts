import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { RETURN_STATUS, ROLE_INTERNAL_TYPE } from "../types/constant.types";

import {
  ParamsDeleteReturnDetailType,
  ParamsUpdateReturnDetailType,
  RequestAddReturnDetailByIdType,
  RequestAddReturnDetailType,
  RequestUpdateReturnDetailType,
} from "../models/return.model";

import { PaginationType } from "../models/pagination.model";

import { ReturnValidations } from "../validations/return.validation";
import { GlobalValidation } from "../validations/global.validation";

import { ReturnControllers } from "../controllers/return.controller";

const returnRoute: Router = Router();

// Menambahkan produk ke return transaction
returnRoute.post(
  "/detail",
  authMiddleware,
  validation<RequestAddReturnDetailType>(ReturnValidations.ADD_RETURN_DETAIL),
  ReturnControllers.addReturnDetail,
);

// Menambahkan detail return berdasarkan ID
returnRoute.post(
  "/by-id/detail",
  authMiddleware,
  validation<RequestAddReturnDetailByIdType>(
    ReturnValidations.ADD_RETURN_DETAIL_BY_ID,
  ),
  ReturnControllers.addReturnDetailById,
);

// Menghapus detail return
returnRoute.delete(
  "/:returnTransactionId/detail/:returnDetailId",
  authMiddleware,
  validationParams<ParamsDeleteReturnDetailType>(
    ReturnValidations.DELETE_RETURN_DETAIL,
  ),
  ReturnControllers.deleteReturnDetail,
);

// Memperbarui detail return
returnRoute.put(
  "/:returnTransactionId/detail/:returnDetailId",
  authMiddleware,
  validationParams<ParamsUpdateReturnDetailType>(
    ReturnValidations.UPDATE_RETURN_DETAIL_PARAMS,
  ),
  validation<RequestUpdateReturnDetailType>(
    ReturnValidations.UPDATE_RETURN_DETAIL,
  ),
  ReturnControllers.updateReturnDetail,
);

// Mendapatkan status draft berdasarkan ID transaksi
returnRoute.get(
  "/draft/transaction/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findStatusDraftByTransactionId,
);

// Mendapatkan detail return
returnRoute.get(
  "/:id/details",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findReturnDetails,
);

// Mengajukan return dari DRAFT menjadi PENDING
returnRoute.patch(
  "/pengajuan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{ id: number; keterangan?: string }>(ReturnValidations.PENGAJUAN),
  ReturnControllers.pengajuan,
);

// Memproses return
returnRoute.patch(
  "/posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{ kodeReferensi: string }>(ReturnValidations.POSTED),
  ReturnControllers.posted,
);

// Memverifikasi return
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

// Mendapatkan semua return berdasarkan transaksi
returnRoute.get(
  "/transaction/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    PaginationType & {
      status?: Lowercase<RETURN_STATUS>;
    }
  >(ReturnValidations.QUERY),
  ReturnControllers.findAll,
);

// Mendapatkan return berdasarkan ID
returnRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.findById,
);

// Menghapus return transaction
returnRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ReturnControllers.deleteReturnTransaction,
);

export default returnRoute;
