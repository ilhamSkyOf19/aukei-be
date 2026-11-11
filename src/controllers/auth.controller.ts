import { NextFunction, Request, Response } from "express";
import {
  RequestLoginPenggunaInternalType,
  PayloadPenggunaInternalType,
  RequestRegisterPenggunaInternalType,
  ResponsePenggunaInternalType,
  RequestUpdateDataPenggunaType,
} from "../models/penggunaInternal.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AuthRequest } from "../types/request.type";
import bcrypt from "bcryptjs";
import {
  accessCookieOptions,
  clearAuthCookies,
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  REFRESH_TOKEN_MAX_AGE,
  refreshCookieOptions,
} from "../utils/auth-token";
import prisma from "../libs/prisma";

export class AuthControllers {
  // REGISTER
  static async register(
    req: Request<{}, {}, RequestRegisterPenggunaInternalType>,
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
        role,
      });

      return ResponseResult.success<ResponsePenggunaInternalType | null>(
        service,
        res,
        201,
        "Pengguna berhasil didaftarkan",
      );
    } catch (error) {
      next(error);
    }
  }

  // LOGIN
  static async login(
    req: Request<{}, {}, RequestLoginPenggunaInternalType>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { identifier, password: rawPassword } = req.body;

      const service = await PenggunaInternalServices.findByIdentifier({
        identifier: identifier.trim(),
      });

      if (!service || !service.isActive) {
        return ResponseResult.error(
          res,
          400,
          "Email/username atau kata sandi tidak valid",
        );
      }

      const isMatch = await bcrypt.compare(
        rawPassword.trim(),
        service.password,
      );

      if (!isMatch) {
        return ResponseResult.error(
          res,
          400,
          "Email/username atau kata sandi tidak valid",
        );
      }

      const { password, ...payload } = service;

      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken();

      await prisma.refreshToken.create({
        data: {
          userId: service.id,
          tokenHash: hashRefreshToken(refreshToken),
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE),
        },
      });

      res.cookie("token", accessToken, accessCookieOptions);
      res.cookie("refreshToken", refreshToken, refreshCookieOptions);

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        payload,
        res,
        200,
        "Berhasil masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // GET CURRENT USER
  static async me(
    req: AuthRequest,
    res: Response<ResponseStructure<PayloadPenggunaInternalType | null>>,
    next: NextFunction,
  ) {
    try {
      const data = req.data;

      if (!data) {
        return ResponseResult.unauthorized(
          res,
          "Sesi tidak valid atau telah berakhir",
        );
      }

      const service = await PenggunaInternalServices.findByIdAndRole({
        id: data.id,
        role: data.role,
      });

      if (!service) {
        return ResponseResult.unauthorized(
          res,
          "Sesi tidak valid atau telah berakhir",
        );
      }

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        service,
        res,
        200,
        "Data pengguna berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // LOGOUT
  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const rawRefreshToken = req.cookies?.refreshToken;

      if (rawRefreshToken) {
        await prisma.refreshToken.updateMany({
          where: {
            tokenHash: hashRefreshToken(rawRefreshToken),
            revokedAt: null,
          },
          data: {
            revokedAt: new Date(),
          },
        });
      }

      clearAuthCookies(res);

      return ResponseResult.success(null, res, 200, "Berhasil keluar");
    } catch (error) {
      next(error);
    }
  }

  // DELETE USER
  static async delete(
    _req: AuthRequest,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findPengguna = await PenggunaInternalServices.findById(id);

      if (!findPengguna) {
        return ResponseResult.error(res, 404, "Pengguna tidak ditemukan");
      }

      if (findPengguna.role === ROLE_INTERNAL_TYPE.OWNER) {
        return ResponseResult.forbidden(
          res,
          "Anda tidak memiliki izin untuk melakukan tindakan ini",
        );
      }

      await PenggunaInternalServices.delete(findPengguna.id);

      return ResponseResult.success(
        null,
        res,
        200,
        "Pengguna berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE PASSWORD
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

      if (!service) {
        return ResponseResult.error(res, 404, "Pengguna tidak ditemukan");
      }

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
        "Kata sandi berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE USER DATA
  static async updateDataPengguna(
    req: AuthRequest<
      {},
      {},
      Partial<
        Pick<RequestUpdateDataPenggunaType, "email" | "nama" | "username">
      >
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

      if (!service) {
        return ResponseResult.error(res, 404, "Pengguna tidak ditemukan");
      }

      return ResponseResult.success<PayloadPenggunaInternalType | null>(
        service,
        res,
        200,
        "Data pengguna berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // REFRESH TOKEN
  static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const rawRefreshToken = req.cookies?.refreshToken;

      if (!rawRefreshToken) {
        clearAuthCookies(res);

        return ResponseResult.unauthorized(
          res,
          "Refresh token tidak ditemukan",
        );
      }

      const tokenHash = hashRefreshToken(rawRefreshToken);

      const storedToken = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (
        !storedToken ||
        storedToken.revokedAt ||
        storedToken.expiresAt <= new Date() ||
        !storedToken.user.isActive
      ) {
        clearAuthCookies(res);

        return ResponseResult.unauthorized(
          res,
          "Sesi tidak valid atau telah berakhir",
        );
      }

      const { user } = storedToken;
      const { password, ...payload } = user;

      const newAccessToken = generateAccessToken(payload);
      const newRefreshToken = generateRefreshToken();
      const now = new Date();

      await prisma.$transaction(async (tx) => {
        const revoked = await tx.refreshToken.updateMany({
          where: {
            id: storedToken.id,
            revokedAt: null,
            expiresAt: { gt: now },
          },
          data: {
            revokedAt: now,
          },
        });

        if (revoked.count !== 1) {
          throw new Error("REFRESH_TOKEN_ALREADY_USED");
        }

        await tx.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash: hashRefreshToken(newRefreshToken),
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE),
          },
        });
      });

      res.cookie("token", newAccessToken, accessCookieOptions);
      res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);

      return ResponseResult.success(null, res, 200, "Sesi berhasil diperbarui");
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "REFRESH_TOKEN_ALREADY_USED"
      ) {
        clearAuthCookies(res);

        return ResponseResult.unauthorized(
          res,
          "Sesi tidak valid atau telah berakhir",
        );
      }

      next(error);
    }
  }
}
