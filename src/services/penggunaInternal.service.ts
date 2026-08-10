import prisma from "../libs/prisma";
import {
  CreatePenggunaInternalType,
  PayloadPenggunaInternalType,
  ResponsePenggunaInternalType,
  toResponsePenggunaInternal,
} from "../models/penggunaInternal.model";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

export class PenggunaInternalServices {
  // create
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

    if (!result) return null;

    return toResponsePenggunaInternal({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE,
    });
  }

  // find by identifier
  static async findByIdentifier(params: {
    identifier: string;
  }): Promise<(ResponsePenggunaInternalType & { password: string }) | null> {
    const { identifier } = params;

    const pengguna = await prisma.penggunaInternal.findUnique({
      where: {
        username: identifier,
        isActive: true,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        password: true,
        isActive: true,
      },
    });

    if (!pengguna) return null;

    return {
      ...pengguna,
      role: pengguna.role as ROLE_INTERNAL_TYPE,
    };
  }

  //   find by id and role
  static async findByIdAndRole(data: {
    id: number;
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponsePenggunaInternalType | null> {
    const pengguna = await prisma.penggunaInternal.findFirst({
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
      },
    });

    if (!pengguna) return null;

    return toResponsePenggunaInternal({
      ...pengguna,
      role: pengguna.role as ROLE_INTERNAL_TYPE,
    });
  }

  // find by id
  static async findById(
    id: number,
  ): Promise<ResponsePenggunaInternalType | null> {
    const pengguna = await prisma.penggunaInternal.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    if (!pengguna) return null;

    return toResponsePenggunaInternal({
      ...pengguna,
      role: pengguna.role as ROLE_INTERNAL_TYPE,
    });
  }

  //   delete by id
  static async delete(id: number): Promise<boolean> {
    const result = await prisma.penggunaInternal.deleteMany({
      where: {
        id,
      },
    });

    return result.count > 0;
  }
}
