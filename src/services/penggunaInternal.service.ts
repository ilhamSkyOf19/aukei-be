import prisma from "../libs/prisma";

import {
  ServiceCreatePenggunaInternalType,
  PayloadPenggunaInternalType,
  ResponsePenggunaInternalType,
  RequestUpdateDataPenggunaType,
} from "../models/penggunaInternal.model";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AppError } from "../types/response.type";

export class PenggunaInternalServices {
  // CREATE
  static async create(
    req: ServiceCreatePenggunaInternalType,
  ): Promise<PayloadPenggunaInternalType | null> {
    const result = await prisma.penggunaInternal.create({
      data: {
        nama: req.nama,
        username: req.username,
        password: req.password,
        role: req.role,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        isActive: true,
      },
    });

    if (!result) {
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.create",
      ]);
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

  // FIND BY IDENTIFIER
  static async findByIdentifier(params: {
    identifier: string;
  }): Promise<(ResponsePenggunaInternalType & { password: string }) | null> {
    const { identifier } = params;

    const result = await prisma.penggunaInternal.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }],
        isActive: true,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        password: true,
        isActive: true,
        email: true,
      },
    });

    if (!result) {
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.findByIdentifier",
      ]);
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

  // FIND BY ID AND ROLE
  static async findByIdAndRole(data: {
    id: number;
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponsePenggunaInternalType | null> {
    const result = await prisma.penggunaInternal.findFirst({
      where: {
        id: data.id,
        role: data.role,
        isActive: true,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        isActive: true,
        email: true,
      },
    });

    if (!result) {
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.findByIdAndRole",
      ]);
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

  // FIND BY ID
  static async findById(
    id: number,
  ): Promise<ResponsePenggunaInternalType | null> {
    const result = await prisma.penggunaInternal.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        email: true,
        isActive: true,
      },
    });

    if (!result) {
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.findById",
      ]);
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

  // DELETE
  static async delete(id: number): Promise<boolean> {
    const result = await prisma.penggunaInternal.deleteMany({
      where: {
        id,
      },
    });

    return result.count > 0;
  }

  // UPDATE PASSWORD
  static async updatePassword(
    id: number,
    req: { password: string },
  ): Promise<PayloadPenggunaInternalType | null> {
    const result = await prisma.penggunaInternal.update({
      where: {
        id,
      },
      data: {
        password: req.password,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    if (!result) {
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.updatePassword",
      ]);
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

  // UPDATE NAME AND EMAIL
  static async updateNameAndEmail(params: {
    id: number;
    data: Partial<
      Pick<RequestUpdateDataPenggunaType, "email" | "nama" | "username">
    >;
  }): Promise<PayloadPenggunaInternalType | null> {
    const { data, id } = params;

    const result = await prisma.penggunaInternal.update({
      where: {
        id,
      },
      data: {
        nama: data.nama,
        email: data.email,
        username: data.username,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        isActive: true,
        email: true,
      },
    });

    if (!result) {
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.updateNameAndEmail",
      ]);
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

  // FIND BY EMAIL
  static async findByEmail(
    email: string,
  ): Promise<PayloadPenggunaInternalType | null> {
    const result = await prisma.penggunaInternal.findFirst({
      where: {
        email,
        isActive: true,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        isActive: true,
        email: true,
      },
    });

    if (!result) {
      return null;
    }

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }
}
