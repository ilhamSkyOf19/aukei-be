import { NextFunction, Response } from "express";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";

export const aclMiddleware =
  (allowRoles: ROLE_INTERNAL_TYPE[]) =>
  async (
    req: AuthRequest,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) => {
    try {
      // get user id
      const data = req.data;

      // check db
      const pengguna = await PenggunaInternalServices.findByIdAndRole({
        id: data?.id!,
        role: data?.role!,
      });
      // check roles
      if (!pengguna || !allowRoles.includes(pengguna.role)) {
        return ResponseResult.error(res, 403, "Forbidden");
      }

      return next();
    } catch (error) {
      // return internal server error
      return ResponseResult.error(res, 500, "Internal server error", [
        "aclMiddleware",
      ]);
    }
  };
