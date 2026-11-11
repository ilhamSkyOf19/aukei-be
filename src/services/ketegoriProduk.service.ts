import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  RequestCreateKategoriProdukType,
  ResponseKategoriProdukType,
  ResponseKategoriProdukOptionType,
  ResponseKategoriProdukWithMetaType,
  RequestUpdateKategoriProdukType,
} from "../models/kategoriProduk.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class KategoriProdukServices {
  static async create(
    req: RequestCreateKategoriProdukType,
  ): Promise<ResponseKategoriProdukType | null> {
    const result = await prisma.kategoriProduk.create({
      data: {
        nama: req.nama,
        keterangan: req.keterangan,
      },
    });

    return result;
  }

  static async update(params: {
    id: number;
    req: RequestUpdateKategoriProdukType;
  }): Promise<ResponseKategoriProdukType | null> {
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

    return result;
  }

  static async findAll(
    query: PaginationType,
  ): Promise<ResponseKategoriProdukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.KategoriProdukWhereInput = {
      ...(search && {
        nama: {
          contains: search,
        },
      }),
    };

    const totalData = await prisma.kategoriProduk.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.kategoriProduk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,
      orderBy: {
        createdAt: sort ? (sort as SORT_ORDER) : "asc",
      },
    });

    return {
      data: result,
      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }

  // find for choose
  static async forChoose(): Promise<ResponseKategoriProdukOptionType[] | null> {
    const result = await prisma.kategoriProduk.findMany({
      select: {
        id: true,
        nama: true,
      },
    });

    return result;
  }

  static async findById(
    id: number,
  ): Promise<ResponseKategoriProdukType | null> {
    const result = await prisma.kategoriProduk.findUnique({
      where: {
        id,
      },
    });

    if (!result) return null;

    return result;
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
