import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  CreateProdukType,
  ProdukResponseType,
  ResponseProdukWithMetaType,
  toProdukResponse,
  toResponseProdukWithMeta,
  UpdateProdukType,
} from "../models/produk.model";

export class ProdukServices {
  private static select = {
    id: true,
    nama: true,
    kode: true,
    hargaBeli: true,
    hargaJual: true,
    stok: true,
    isiPerBox: true,
    stokMinimum: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,

    kategori: {
      select: {
        id: true,
        nama: true,
        keterangan: true,
      },
    },
  };

  static async create(
    req: CreateProdukType,
  ): Promise<ProdukResponseType | null> {
    const result = await prisma.produk.create({
      data: {
        kategoriId: req.kategoriId,
        nama: req.nama,
        kode: req.kode,
        hargaBeli: req.hargaBeli,
        hargaJual: req.hargaJual,
        stok: req.stok,
        isiPerBox: req.isiPerBox,
        stokMinimum: req.stokMinimum,
      },
      select: this.select,
    });

    return toProdukResponse(result as ProdukResponseType);
  }

  static async update(
    id: number,
    req: UpdateProdukType,
  ): Promise<ProdukResponseType | null> {
    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: req,
      select: this.select,
    });

    return toProdukResponse(result as ProdukResponseType);
  }

  static async findAll(
    query: PaginationType,
  ): Promise<ResponseProdukWithMetaType> {
    const { page = 1, limit = 10, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.ProdukWhereInput = {
      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },

          {
            kode: {
              contains: search,
            },
          },

          {
            kategori: {
              nama: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    const totalData = await prisma.produk.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.produk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: this.select,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return toResponseProdukWithMeta(
      result.map((item) => toProdukResponse(item as ProdukResponseType)),
      {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    );
  }

  static async findById(id: number): Promise<ProdukResponseType | null> {
    const result = await prisma.produk.findUnique({
      where: {
        id,
      },
      select: this.select,
    });

    if (!result) return null;

    return toProdukResponse(result as ProdukResponseType);
  }

  static async delete(id: number): Promise<boolean> {
    const result = await prisma.produk.deleteMany({
      where: {
        id,
      },
    });

    return result.count > 0;
  }
}
