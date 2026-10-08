import { NextFunction, Request, Response } from "express";
import {
  LoginPenggunaInternalType,
  PayloadPenggunaInternalType,
  RegisterPenggunaInternalType,
  ResponsePenggunaInternalType,
  UpdateDataPenggunaType,
} from "../models/penggunaInternal.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { generateAccessToken } from "../utils/jwt";
import { COOKIE_MAX_AGE, ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import bcrypt from "bcryptjs";

export class AuthControllers {
  static async register(
    req: Request<{}, {}, RegisterPenggunaInternalType>,
    res: Response<ResponseStructure<ResponsePenggunaInternalType | null>>,
    next: NextFunction,
  ) {
    try {
      const { nama, password, role, username } = req.body;

      const hashedPassword = await bcrypt.hash(password, 10);

      const service = await PenggunaInternalServices.create({
        nama: nama.trim(),
        username: username.trim(),
        password: hashedPassword,
        role: role,
      });

      return ResponseResult.success<ResponsePenggunaInternalType | null>(
        service,
        res,
        201,
        "success register user",
      );
    } catch (error) {
      next(error);
    }
  }

  static async login(
    req: Request<{}, {}, LoginPenggunaInternalType>,
    res: Response<ResponseStructure<PayloadPenggunaInternalType | null>>,
    next: NextFunction,
  ) {
    try {
      const { identifier, password: rawPassword } = req.body;

      const service = await PenggunaInternalServices.findByIdentifier({
        identifier: identifier.trim(),
      });

      if (!service) return ResponseResult.error(res, 400, "Data tidak valid");

      const isMatch = await bcrypt.compare(
        rawPassword.trim(),
        service.password,
      );

      if (!isMatch) return ResponseResult.error(res, 400, "Data tidak valid");

      const { password, ...payload } = service;

      const token = generateAccessToken(payload);

      const isProduction = process.env.NODE_ENV === "production";

      res.cookie("token", token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
        maxAge: COOKIE_MAX_AGE,
        path: "/api",
      });

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        payload,
        res,
        200,
        "success login user",
      );
    } catch (error) {
      next(error);
    }
  }

  static async me(
    req: AuthRequest,
    res: Response<ResponseStructure<PayloadPenggunaInternalType | null>>,
    next: NextFunction,
  ) {
    try {
      const data = req.data;

      if (!data) return ResponseResult.unauthorized(res, "Token not found");

      const service = await PenggunaInternalServices.findByIdAndRole({
        id: data.id,
        role: data.role,
      });

      if (!service) return ResponseResult.unauthorized(res, "Token not found");

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        service,
        res,
        200,
        "success login user",
      );
    } catch (error) {
      next(error);
    }
  }

  static async logout(
    req: Request,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      res.clearCookie("token", {
        path: "/api",
      });

      return ResponseResult.success(null, res, 200, "success logout user");
    } catch (error) {
      next(error);
    }
  }

  static async delete(
    req: AuthRequest,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findPengguna = await PenggunaInternalServices.findById(id);

      if (!findPengguna)
        return ResponseResult.error(res, 404, "User not found");

      if (findPengguna.role === ROLE_INTERNAL_TYPE.OWNER)
        return ResponseResult.forbidden(res, "Forbidden");

      await PenggunaInternalServices.delete(findPengguna.id);

      return ResponseResult.success(null, res, 200, "success delete user");
    } catch (error) {
      next(error);
    }
  }

  static async updatePassword(
    req: AuthRequest<{}, {}, { password: string; confirmPassword: string }>,
    res: Response<ResponseStructure<PayloadPenggunaInternalType | null>>,
    next: NextFunction,
  ) {
    try {
      const { id } = req.data as PayloadPenggunaInternalType;

      const { password } = req.body;
      const hashedPassword = await bcrypt.hash(password, 10);

      const service = await PenggunaInternalServices.updatePassword(id, {
        password: hashedPassword,
      });

      if (!service) return ResponseResult.error(res, 404, "User not found");

      const resetToken: string | null = req.cookies?.reset_token;

      if (resetToken) {
        res.clearCookie("reset_token", {
          path: "/api",
        });
      }

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        service,
        res,
        200,
        "success update password",
      );
    } catch (error) {
      console.log(error);
    }
  }

  static async updateDataPengguna(
    req: AuthRequest<
      {},
      {},
      Partial<Pick<UpdateDataPenggunaType, "email" | "nama" | "username">>
    >,
    res: Response<ResponseStructure<PayloadPenggunaInternalType | null>>,
    next: NextFunction,
  ) {
    try {
      const { id } = req.data as PayloadPenggunaInternalType;

      const { email, nama, username } = req.body;

      const service = await PenggunaInternalServices.updateNameAndEmail({
        id,
        data: {
          email,
          nama,
          username,
        },
      });

      if (!service) return ResponseResult.error(res, 404, "User not found");

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        service,
        res,
        200,
        "success update password",
      );
    } catch (error) {
      next(error);
    }
  }
}
