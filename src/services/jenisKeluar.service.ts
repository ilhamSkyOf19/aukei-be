import prisma from "../libs/prisma";
import {
  CreateJenisKeluarType,
  ResponseJenisKeluarType,
  toResponseJenisKeluar,
  UpdateJenisKeluarType,
} from "../models/jenisKeluar.model";

export class JenisKeluarServices {
  // find all
  static async findAll(): Promise<ResponseJenisKeluarType[] | null> {
    // call db
    const result = await prisma.jenisKeluar.findMany({
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result.map((item) => toResponseJenisKeluar(item));
  }

  // find by id
  static async findById(id: number): Promise<ResponseJenisKeluarType | null> {
    // call db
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

    // not found
    if (!result) {
      return null;
    }

    // return
    return toResponseJenisKeluar(result);
  }

  // create
  static async create(
    req: CreateJenisKeluarType,
  ): Promise<ResponseJenisKeluarType | null> {
    // call db
    const result = await prisma.jenisKeluar.create({
      data: req,
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // return
    return toResponseJenisKeluar(result);
  }

  // update
  static async update(
    req: UpdateJenisKeluarType,
  ): Promise<ResponseJenisKeluarType | null> {
    // call db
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
    // return
    return toResponseJenisKeluar(result);
  }

  // detele
  static async delete(id: number): Promise<ResponseJenisKeluarType | null> {
    // call db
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

    // return
    return toResponseJenisKeluar(result);
  }

  // check jenis keluar in barang keluar
  static async checkJenisKeluarInBarang(id: number): Promise<boolean> {
    // call db
    const result = await prisma.barangKeluar.count({
      where: {
        jenisKeluarId: id,
      },
    });

    return result > 0;
  }
}
