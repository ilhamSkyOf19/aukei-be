import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  CreateKategoriProdukType,
  KategoriProdukResponseType,
  ResponseKategoriProdukChooseType,
  ResponseKategoriProdukWithMetaType,
  toKategoriProdukResponse,
  UpdateKategoriProdukType,
} from "../models/kategoriProduk.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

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

  static async findAll(
    query: PaginationType,
  ): Promise<ResponseKategoriProdukWithMetaType | null> {
    const { page = 1, limit = 10, search, sort } = query;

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
      data: result.map(toKategoriProdukResponse),
      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }

  // find for choose
  static async forChoose(): Promise<ResponseKategoriProdukChooseType[] | null> {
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
