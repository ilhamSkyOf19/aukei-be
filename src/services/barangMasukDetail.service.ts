import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  CreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  toResponseBarangMasukDetail,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangMasukDetailServices {
  // add barang masuk
  static async addBarangMasuk(params: {
    req: (Omit<CreateBarangMasukDetailType, "produkId"> & {
      produkId: number;
      hargaBeli: number;
      isiPerBox: number;
      jumlahStok?: number;
    })[];
    tx?: Prisma.TransactionClient;
  }): Promise<number> {
    const { req, tx } = params;

    const result = await (tx ?? prisma).$transaction(async (tx) => {
      // create detail
      const create = await tx.detailBarangMasuk.createMany({
        data: req.map((item) => ({
          barangMasukId: item.barangMasukId,
          produkId: item.produkId,
          jumlahBox: item.jumlahBox,
          hargaBeli: item.hargaBeli,
          isiPerBox: item.isiPerBox,
          jumlahStok: item.jumlahStok ?? item.jumlahBox * item.isiPerBox,
          sisaStok: 0,
        })),
      });

      return create.count;
    });

    return result;
  }

  // get batch
  static async getBacth(
    produkId: number,
  ): Promise<{ id: number; hargaBeli: number; sisaStok: number }[]> {
    const batches = await prisma.detailBarangMasuk.findMany({
      where: {
        produkId,
        sisaStok: {
          gt: 0,
        },
        barangMasuk: {
          status: "POSTED",
        },
      },
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
        hargaBeli: true,
        sisaStok: true,
      },
    });

    return batches;
  }

  // update barang masuk
  static async updateBarangMasuk(params: {
    id: number;
    req: UpdateBarangMasukDetailType & {
      isiPerBox?: number;
      jumlahStok?: number;
    };
  }): Promise<ResponseBarangMasukDetailType | null> {
    const {
      req: { jumlahBox, produkId, hargaBeli, isiPerBox, jumlahStok },
      id,
    } = params;

    const result = await prisma.detailBarangMasuk.update({
      where: {
        id,
        barangMasuk: {
          status: {
            in: [STATUS_INVENTORI_TYPE.DRAFT, STATUS_INVENTORI_TYPE.REJECTED],
          },
        },
      },
      data: {
        produkId: produkId,
        jumlahBox,
        hargaBeli,
        isiPerBox,
        jumlahStok,
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        isiPerBox: true,
        jumlahStok: true,
        sisaStok: true,
        produk: {
          select: {
            id: true,
            nama: true,
            kategori: {
              select: {
                id: true,
                nama: true,
                keterangan: true,
              },
            },
            img: true,
            kode: true,
            stok: true,
            isActive: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return toResponseBarangMasukDetail({
      ...result,
      produk: {
        ...result.produk,
        hargaBeli: result.hargaBeli,
        isiPerBox: result.isiPerBox,
      },
    });
  }

  // find by id
  static async findManyByIds(
    ids: number[],
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukDetailType[] | null> {
    // call db
    const result = await (tx ?? prisma).detailBarangMasuk.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        isiPerBox: true,
        jumlahStok: true,
        sisaStok: true,
        produk: {
          select: {
            id: true,
            nama: true,
            kategori: {
              select: {
                id: true,
                nama: true,
                keterangan: true,
              },
            },
            img: true,
            kode: true,
            isActive: true,
            stok: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return result.map((item) =>
      toResponseBarangMasukDetail({
        ...item,
        produk: {
          ...item.produk,
          hargaBeli: item.hargaBeli,
          isiPerBox: item.isiPerBox,
        },
      }),
    );
  }

  // find by id
  static async findById(
    id: number,
  ): Promise<ResponseBarangMasukDetailType | null> {
    // call db
    const result = await prisma.detailBarangMasuk.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        jumlahStok: true,
        sisaStok: true,
        isiPerBox: true,
        produk: {
          select: {
            id: true,
            nama: true,
            kategori: {
              select: {
                id: true,
                nama: true,
                keterangan: true,
              },
            },
            img: true,
            kode: true,
            stok: true,
            isActive: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return toResponseBarangMasukDetail({
      ...result,
      produk: {
        ...result.produk,
        hargaBeli: result.hargaBeli,
        isiPerBox: result.isiPerBox,
      },
    });
  }

  // delete by id
  static async deleteById(params: { id: number }): Promise<boolean> {
    const { id } = params;

    // call db
    const result = await prisma.detailBarangMasuk.delete({
      where: {
        id,
      },
    });

    // check result
    if (!result) return false;

    return true;
  }
}
