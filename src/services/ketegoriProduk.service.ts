import prisma from "../libs/prisma";
import {
  CreateKategoriProdukType,
  KategoriProdukResponseType,
  toKategoriProdukResponse,
  UpdateKategoriProdukType,
} from "../models/kategoriProduk.model";

export class KategoriProdukServices {
  static async create(
    req: CreateKategoriProdukType,
  ): Promise<KategoriProdukResponseType | null> {
    const result = await prisma.kategoriProduk.create({
      data: {
        nama: req.nama,
        keterangan: req.keterangan,
      },
    });

    return toKategoriProdukResponse(result);
  }

  static async update(params: {
    id: number;
    req: UpdateKategoriProdukType;
  }): Promise<KategoriProdukResponseType | null> {
    const { id, req } = params;

    const result = await prisma.kategoriProduk.update({
      where: {
        id,
      },
      data: {
        ...(req.nama !== undefined && {
          nama: req.nama,
        }),
        ...(req.keterangan !== undefined && {
          keterangan: req.keterangan,
        }),
      },
    });

    return toKategoriProdukResponse(result);
  }

  static async findAll(): Promise<KategoriProdukResponseType[]> {
    const result = await prisma.kategoriProduk.findMany({
      orderBy: {
        nama: "asc",
      },
    });

    return result.map(toKategoriProdukResponse);
  }

  static async findById(
    id: number,
  ): Promise<KategoriProdukResponseType | null> {
    const result = await prisma.kategoriProduk.findUnique({
      where: {
        id,
      },
    });

    if (!result) return null;

    return toKategoriProdukResponse(result);
  }

  static async delete(id: number): Promise<boolean> {
    const result = await prisma.kategoriProduk.deleteMany({
      where: {
        id,
      },
    });

    return result.count > 0;
  }
}
