import prisma from "../libs/prisma";
import { UpdatePelangganType } from "../models/pelanggan.model";
import {
  CreatePenggunaInternalType,
  PayloadPenggunaInternalType,
  ResponsePenggunaInternalType,
  toResponsePenggunaInternal,
  UpdateDataPenggunaType,
} from "../models/penggunaInternal.model";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AppError } from "../types/response.type";

export class PenggunaInternalServices {
  static async create(
    req: CreatePenggunaInternalType,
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

    if (!result)
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.create",
      ]);

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }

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

    if (!result)
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.findByIdentifier",
      ]);

    return {
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    };
  }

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

    if (!result)
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.findByIdAndRole",
      ]);

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }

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

    if (!result)
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.findById",
      ]);

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }

  static async delete(id: number): Promise<boolean> {
    const result = await prisma.penggunaInternal.deleteMany({
      where: {
        id,
      },
    });

    return result.count > 0;
  }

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

    if (!result)
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.updatePassword",
      ]);

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }

  static async updateNameAndEmail(params: {
    id: number;
    data: Partial<Pick<UpdateDataPenggunaType, "email" | "nama" | "username">>;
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

    if (!result)
      throw new AppError("Data gagal diproses", 400, [
        "PenggunaInternalServices.updateNameAndEmail",
      ]);

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }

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

    if (!result) return null;

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }
}
