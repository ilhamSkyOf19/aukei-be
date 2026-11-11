import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  ResponseActivationCodeType,
  toResponseActivationCodeType,
} from "../models/activationCode.model";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

export class ActivationCodeService {
  private static select: Prisma.ActivationCodeSelect = {
    id: true,
    expiredAt: true,
    pengguna: {
      select: {
        id: true,
        nama: true,
        username: true,
        email: true,
        isActive: true,
        role: true,
      },
    },
  };

  private static getExpiredAt(): Date {
    return new Date(Date.now() + 5 * 60 * 1000);
  }

  static async create(params: {
    code: number;
    penggunaId: number;
  }): Promise<ResponseActivationCodeType | null> {
    const { code, penggunaId } = params;
    const expiredAt = this.getExpiredAt();

    const result = await prisma.activationCode.upsert({
      where: {
        penggunaId,
      },
      create: {
        code: code.toString(),
        penggunaId,
        expiredAt,
      },
      update: {
        code: code.toString(),
        expiredAt,
        resetToken: null,
      },
      select: this.select,
    });

    return toResponseActivationCodeType({
      id: result.id,
      expiredAt: result.expiredAt,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async checkExpired(params: { penggunaId: number }): Promise<boolean> {
    const { penggunaId } = params;

    const result = await prisma.activationCode.findFirst({
      where: {
        penggunaId,
        expiredAt: {
          gte: new Date(),
        },
      },
      select: {
        id: true,
      },
    });

    return Boolean(result);
  }

  static async resend(params: {
    penggunaId: number;
    code: number;
  }): Promise<ResponseActivationCodeType | null> {
    const { penggunaId, code } = params;
    const expiredAt = this.getExpiredAt();

    const result = await prisma.activationCode.update({
      where: {
        penggunaId,
      },
      data: {
        code: code.toString(),
        expiredAt,
        resetToken: null,
      },
      select: this.select,
    });

    return toResponseActivationCodeType({
      id: result.id,
      expiredAt: result.expiredAt,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async findActivationCode(params: {
    code: number;
    penggunaId: number;
  }): Promise<ResponseActivationCodeType | null> {
    const { code, penggunaId } = params;

    const result = await prisma.activationCode.findFirst({
      where: {
        code: code.toString(),
        penggunaId,
        expiredAt: {
          gte: new Date(),
        },
      },
      select: this.select,
    });

    if (!result) return null;

    return toResponseActivationCodeType({
      id: result.id,
      expiredAt: result.expiredAt,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async findByResetToken(params: {
    resetToken: string;
  }): Promise<ResponseActivationCodeType | null> {
    const { resetToken } = params;

    const result = await prisma.activationCode.findFirst({
      where: {
        resetToken,
      },
      select: this.select,
    });

    if (!result) return null;

    return toResponseActivationCodeType({
      id: result.id,
      expiredAt: result.expiredAt,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async updateResetToken(params: {
    id: number;
    resetToken: string;
  }): Promise<ResponseActivationCodeType | null> {
    const { id, resetToken } = params;

    const result = await prisma.activationCode.update({
      where: {
        id,
      },
      data: {
        code: "",
        resetToken,
      },
      select: this.select,
    });

    return toResponseActivationCodeType({
      id: result.id,
      expiredAt: result.expiredAt,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async delete(params: { penggunaId: number }): Promise<boolean> {
    const { penggunaId } = params;

    await prisma.activationCode.delete({
      where: {
        penggunaId,
      },
    });

    return true;
  }
}
