import prisma from "../libs/prisma";

import {
  RequestCreateJenisKeluarType,
  ResponseJenisKeluarType,
  RequestUpdateJenisKeluarType,
} from "../models/jenisKeluar.model";

export class JenisKeluarServices {
  // FIND ALL
  static async findAll(): Promise<ResponseJenisKeluarType[] | null> {
    const result = await prisma.jenisKeluar.findMany({
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result;
  }

  // FIND BY ID
  static async findById(id: number): Promise<ResponseJenisKeluarType | null> {
    const result = await prisma.jenisKeluar.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!result) {
      return null;
    }

    return result;
  }

  // CREATE
  static async create(
    req: RequestCreateJenisKeluarType,
  ): Promise<ResponseJenisKeluarType | null> {
    const result = await prisma.jenisKeluar.create({
      data: req,
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result;
  }

  // UPDATE
  static async update(
    req: RequestUpdateJenisKeluarType & {
      id: number;
    },
  ): Promise<ResponseJenisKeluarType | null> {
    const result = await prisma.jenisKeluar.update({
      where: {
        id: req.id,
      },
      data: {
        nama: req.nama,
      },
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result;
  }

  // DELETE
  static async delete(id: number): Promise<ResponseJenisKeluarType | null> {
    const result = await prisma.jenisKeluar.delete({
      where: {
        id,
      },
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result;
  }

  // CHECK JENIS KELUAR IN BARANG KELUAR
  static async checkJenisKeluarInBarang(id: number): Promise<boolean> {
    const result = await prisma.barangKeluar.count({
      where: {
        jenisKeluarId: id,
      },
    });

    return result > 0;
  }
}
