import { NextFunction, Response } from "express";

import { ActivationCodeService } from "../services/activationCode.service";
import { AuthRequest } from "../types/request.type";
import { ResponseResult, ResponseStructure } from "../types/response.type";
export const resetPasswordMiddleware = async (
  req: AuthRequest,
  res: Response<ResponseStructure<null>>,
  next: NextFunction,
) => {
  try {
    const resetToken: string | null = req.cookies?.reset_token;

    if (!resetToken) return ResponseResult.unauthorized(res, "Token not found");

    const payload = await ActivationCodeService.findByResetToken({
      resetToken,
    });

    if (!payload) return ResponseResult.unauthorized(res, "Token not found");

    req.data = {
      id: payload.pengguna.id,
      nama: payload.pengguna.nama,
      email: payload.pengguna.email,
      role: payload.pengguna.role,
      username: payload.pengguna.username,
    };

    next();
  } catch (error) {
    console.log(error);
    next(error);
  }
};
