import { NextFunction, Request, Response } from "express";
import {
  LoginPenggunaInternalType,
  PayloadPenggunaInternalType,
  RegisterPenggunaInternalType,
  ResponsePenggunaInternalType,
} from "../models/penggunaInternal.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { generateAccessToken } from "../utils/jwt";
import { COOKIE_MAX_AGE, ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import bcrypt from "bcryptjs";

export class AuthControllers {
  // register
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

  // login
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

      // PRODUCTION
      // res.cookie("token", token, {
      //   httpOnly: true,
      //   secure: process.env.NODE_ENV === "production",
      //   sameSite: "none",
      //   maxAge: COOKIE_MAX_AGE,k
      //   path: "/api",
      // });

      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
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

  //   auth me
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

  // logout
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

  // delete
  static async delete(
    req: AuthRequest,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id } = res.locals.validatedParams;

      const findPengguna = await PenggunaInternalServices.findById(id);

      if (!findPengguna)
        return ResponseResult.error(res, 404, "User not found");

      // check if user is owner
      if (findPengguna.role === ROLE_INTERNAL_TYPE.OWNER)
        return ResponseResult.forbidden(res, "Forbidden");

      await PenggunaInternalServices.delete(findPengguna.id);

      return ResponseResult.success(null, res, 200, "success delete user");
    } catch (error) {
      next(error);
    }
  }
}
