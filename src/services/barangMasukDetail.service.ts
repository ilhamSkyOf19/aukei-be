import prisma from "../libs/prisma";
import {
  CreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  toResponseBarangMasukDetail,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_BARANG_MASUK_TYPE } from "../types/constant.types";

export class BarangMasukDetailServices {
  // add barang masuk
  static async addBarangMasuk(params: {
    req: CreateBarangMasukDetailType;
  }): Promise<ResponseBarangMasukDetailType | null> {
    const {
      req: { barangMasukId, jumlahBox, produkId },
    } = params;

    const result = await prisma.detailBarangMasuk.create({
      data: {
        barangMasukId: barangMasukId,
        jumlahBox: jumlahBox,
        produkId: produkId,
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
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
            hargaBeli: true,
            stok: true,
            isiPerBox: true,
            isActive: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return toResponseBarangMasukDetail(result);
  }

  // update barang masuk
  static async updateBarangMasuk(params: {
    id: number;
    req: UpdateBarangMasukDetailType;
  }): Promise<ResponseBarangMasukDetailType | null> {
    const {
      req: { jumlahBox, produkId },
      id,
    } = params;

    const result = await prisma.detailBarangMasuk.update({
      where: {
        id,
      },
      data: {
        jumlahBox: jumlahBox,
        produkId: produkId,
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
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
            hargaBeli: true,
            stok: true,
            isiPerBox: true,
            isActive: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return toResponseBarangMasukDetail(result);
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
            hargaBeli: true,
            stok: true,
            isiPerBox: true,
            isActive: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return result.map((item) => toResponseBarangMasukDetail(item));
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
            hargaBeli: true,
            stok: true,
            isiPerBox: true,
            isActive: true,
          },
        },
      },
    });

    // check result
    if (!result) return null;

    return toResponseBarangMasukDetail(result);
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
