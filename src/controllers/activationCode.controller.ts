import crypto from "crypto";
import { NextFunction, Request, Response } from "express";
import { generateCode } from "../helpers/code";
import {
  RequestActivationCodeType,
  RequestSendEmailType,
  ResponseActivationCodeType,
} from "../models/activationCode.model";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { ActivationCodeService } from "../services/activationCode.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { renderMailHtml, sendEmail } from "../utils/mail/mail";
import { ENV } from "../utils/env/env";

export class ActivationCodeController {
  // CREATE
  static async create(
    req: Request<{}, {}, RequestSendEmailType>,
    res: Response<ResponseStructure<ResponseActivationCodeType | null>>,
    next: NextFunction,
  ) {
    try {
      const { email } = req.body;

      const findPengguna = await PenggunaInternalServices.findByEmail(
        email.trim(),
      );

      if (!findPengguna) {
        return ResponseResult.error(res, 400, "email tidak ditemukan", [
          "email",
        ]);
      }

      const checkExpired = await ActivationCodeService.checkExpired({
        penggunaId: findPengguna.id,
      });

      if (checkExpired) {
        return ResponseResult.error(res, 400, "activation code not expired", [
          "not-expired",
        ]);
      }

      const code = generateCode();

      const service = await ActivationCodeService.create({
        code,
        penggunaId: findPengguna.id,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "activation code not created");
      }

      const contentEmail = await renderMailHtml({
        template: "reset-password.ejs",
        data: {
          name: findPengguna.nama,
          email: findPengguna.email,
          activationCode: code,
        },
      });

      await sendEmail({
        from: `"Toko Aukei | Javafon" <${ENV.EMAIL_SMTP_USER}>`,
        to: findPengguna.email!,
        html: contentEmail,
        subject: "Reset Password",
      });

      return ResponseResult.success<ResponseActivationCodeType | null>(
        service,
        res,
        200,
        "success create activation code",
      );
    } catch (error) {
      next(error);
    }
  }

  // RESEND
  static async resend(
    req: Request<{}, {}, RequestSendEmailType>,
    res: Response<ResponseStructure<ResponseActivationCodeType | null>>,
    next: NextFunction,
  ) {
    try {
      const { email } = req.body;

      const findPengguna = await PenggunaInternalServices.findByEmail(
        email.trim(),
      );

      if (!findPengguna) {
        return ResponseResult.error(res, 400, "email tidak ditemukan");
      }

      const checkExpired = await ActivationCodeService.checkExpired({
        penggunaId: findPengguna.id,
      });

      if (checkExpired) {
        return ResponseResult.error(res, 400, "activation code not expired");
      }

      const code = generateCode();

      const service = await ActivationCodeService.resend({
        code,
        penggunaId: findPengguna.id,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "activation code not created");
      }

      const contentEmail = await renderMailHtml({
        template: "reset-password.ejs",
        data: {
          name: findPengguna.nama,
          email: findPengguna.email,
          activationCode: code,
        },
      });

      await sendEmail({
        from: `"Toko Aukei | Javafon" <${ENV.EMAIL_SMTP_USER}>`,
        to: findPengguna.email!,
        html: contentEmail,
        subject: "Reset Password",
      });

      return ResponseResult.success<ResponseActivationCodeType | null>(
        service,
        res,
        200,
        "success create activation code",
      );
    } catch (error) {
      next(error);
    }
  }

  // VERIFY CODE
  static async verifyCode(
    req: Request<{}, {}, RequestSendEmailType & RequestActivationCodeType>,
    res: Response<ResponseStructure<ResponseActivationCodeType | null>>,
    next: NextFunction,
  ) {
    try {
      const { code, email } = req.body;

      const findPengguna = await PenggunaInternalServices.findByEmail(
        email.trim(),
      );

      if (!findPengguna) {
        return ResponseResult.error(res, 400, "email tidak ditemukan");
      }

      const findActivation = await ActivationCodeService.findActivationCode({
        code,
        penggunaId: findPengguna.id,
      });

      if (!findActivation) {
        return ResponseResult.error(res, 400, "activation code not found");
      }

      const resetToken = crypto.randomUUID();

      await ActivationCodeService.updateResetToken({
        id: findActivation.id,
        resetToken,
      });

      res.cookie("reset_token", resetToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict" as const,
        maxAge: 5 * 60 * 1000,
        path: "/api",
      });

      return ResponseResult.success<ResponseActivationCodeType | null>(
        findActivation,
        res,
        200,
        "success activation code",
      );
    } catch (error) {
      next(error);
    }
  }

  // CHECK TOKEN
  static async cekToken(
    _req: Request,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      return ResponseResult.success<null>(null, res, 200, "Token is valid");
    } catch (error) {
      next(error);
    }
  }
}
