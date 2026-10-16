import { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import { AuthRequest } from "../types/request.type";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ENV } from "../utils/env/env";
import { PayloadPenggunaInternalType } from "../models/penggunaInternal.model";
export const authMiddleware = (
  req: AuthRequest,
  res: Response<ResponseStructure<null>>,
  next: NextFunction,
) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return ResponseResult.unauthorized(res, "Access token tidak ditemukan");
    }

    const payload = jwt.verify(
      token,
      ENV.SECRET_KEY,
    ) as PayloadPenggunaInternalType;

    req.data = {
      id: payload.id,
      nama: payload.nama,
      username: payload.username,
      role: payload.role,
      email: payload.email,
    };

    next();
  } catch (error) {
    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError
    ) {
      return ResponseResult.unauthorized(
        res,
        "Access token tidak valid atau kedaluwarsa",
      );
    }

    next(error);
  }
};
