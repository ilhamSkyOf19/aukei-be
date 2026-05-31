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
    // get token from cookie
    const token: string = req.cookies?.token;

    // cek token
    if (!token) return ResponseResult.unauthorized(res, "Unauthorized");

    // get payload
    const payload = jwt.verify(
      token,
      ENV.SECRET_KEY,
    ) as PayloadPenggunaInternalType;

    // set request user
    req.data = {
      id: payload.id,
      nama: payload.nama,
      username: payload.username,
      role: payload.role,
    };

    // next
    next();
  } catch (error) {
    // error handler
    console.log(error);
    next(error);
  }
};
