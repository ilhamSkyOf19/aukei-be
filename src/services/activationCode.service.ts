import prisma from "../libs/prisma";
import {
  ResponseActivationType,
  toResponseActivationType,
} from "../models/activationCode.model";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

export class ActivationCodeService {
  static async create(params: {
    code: number;
    penggunaId: number;
  }): Promise<ResponseActivationType | null> {
    const { code, penggunaId } = params;

    const AddFiveMinutes = new Date(Date.now() + 5 * 60 * 1000);

    const result = await prisma.activationCode.upsert({
      where: {
        penggunaId,
      },
      create: {
        code: code.toString(),
        penggunaId,
        expiredAt: AddFiveMinutes,
      },
      update: {
        code: code.toString(),
        expiredAt: AddFiveMinutes,
        resetToken: null,
      },
      select: {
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
      },
    });

    if (!result) return null;

    return toResponseActivationType({
      expiredAt: result.expiredAt,
      id: result.id,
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
    });

    if (!result) return false;

    return true;
  }

  static async resend(params: {
    penggunaId: number;
    code: number;
  }): Promise<ResponseActivationType | null> {
    const { penggunaId, code } = params;

    const AddFiveMinutes = new Date(Date.now() + 5 * 60 * 1000);

    const result = await prisma.activationCode.update({
      where: {
        penggunaId,
      },
      data: {
        code: code.toString(),
        expiredAt: AddFiveMinutes,
        resetToken: null,
      },
      select: {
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
      },
    });

    if (!result) return null;

    return toResponseActivationType({
      expiredAt: result.expiredAt,
      id: result.id,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async findActivationCode(params: {
    code: number;
    penggunaId: number;
  }): Promise<ResponseActivationType | null> {
    const { code, penggunaId } = params;

    const result = await prisma.activationCode.findFirst({
      where: {
        code: code.toString(),
        penggunaId,
        expiredAt: {
          gte: new Date(),
        },
      },
      select: {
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
      },
    });

    if (!result) return null;

    return toResponseActivationType({
      expiredAt: result.expiredAt,
      id: result.id,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async findByResetToken(params: {
    resetToken: string;
  }): Promise<ResponseActivationType | null> {
    const { resetToken } = params;

    const result = await prisma.activationCode.findFirst({
      where: {
        resetToken,
      },
      select: {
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
      },
    });

    if (!result) return null;

    return toResponseActivationType({
      expiredAt: result.expiredAt,
      id: result.id,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async updateResetToken(params: {
    id: number;
    resetToken: string;
  }): Promise<ResponseActivationType | null> {
    const { id, resetToken } = params;

    const result = await prisma.activationCode.update({
      where: {
        id,
      },
      data: {
        code: "",
        resetToken,
      },
      select: {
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
      },
    });

    if (!result) return null;

    return toResponseActivationType({
      expiredAt: result.expiredAt,
      id: result.id,
      pengguna: {
        ...result.pengguna,
        role: result.pengguna.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  static async delete(params: { penggunaId: number }): Promise<boolean> {
    const { penggunaId } = params;

    const result = await prisma.activationCode.delete({
      where: {
        penggunaId,
      },
    });

    if (!result) return false;

    return true;
  }
}
