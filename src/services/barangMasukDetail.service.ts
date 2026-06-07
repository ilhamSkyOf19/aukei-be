import prisma from "../libs/prisma";
import {
  CreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  toResponseBarangMasukDetail,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";

export class BarangMasukDetailServices {
  // add barang masuk
  static async addBarangMasuk(params: {
    req: (Omit<CreateBarangMasukDetailType, "produkId"> & {
      produkId: number;
      hargaBeli: number;
      isiPerBox: number;
    })[];
  }): Promise<number> {
    const { req } = params;

    const result = await prisma.$transaction(async (tx) => {
      // create detail
      const create = await tx.detailBarangMasuk.createMany({
        data: req.map((item) => ({
          barangMasukId: item.barangMasukId,
          produkId: item.produkId,
          jumlahBox: item.jumlahBox,
          hargaBeli: item.hargaBeli,
          isiPerBox: item.isiPerBox,
        })),
      });

      // // update stok produk
      // await Promise.all(
      //   req.map((item) =>
      //     tx.produk.update({
      //       where: {
      //         id: item.produkId,
      //       },
      //       data: {
      //         stok: {
      //           increment: item.jumlahStok,
      //         },
      //       },
      //     }),
      //   ),
      // );

      return create.count;
    });

    return result;
  }

  // update barang masuk
  static async updateBarangMasuk(params: {
    id: number;
    req: UpdateBarangMasukDetailType & {
      hargaBeli?: number;
      isiPerBox?: number;
    };
  }): Promise<ResponseBarangMasukDetailType | null> {
    const {
      req: { jumlahBox, produkId, hargaBeli, isiPerBox },
      id,
    } = params;

    const result = await prisma.detailBarangMasuk.update({
      where: {
        id,
      },
      data: {
        jumlahBox: jumlahBox,
        produkId: produkId,
        hargaBeli,
        isiPerBox,
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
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

  // find by id
  static async findManyByIds(
    ids: number[],
  ): Promise<ResponseBarangMasukDetailType[] | null> {
    // call db
    const result = await prisma.detailBarangMasuk.findMany({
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
