import prisma from "../libs/prisma";
import { ResponseBarangKeluarWithDetailType } from "../models/barangKeluar.model";
import {
  CreateBarangKeluarDetailType,
  ResponseBarangKeluarDetailType,
  toResponseBarangKeluarDetail,
  UpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangKeluarDetailServices {
  // add barang keluar
  static async addBarangKeluar(params: {
    req: CreateBarangKeluarDetailType;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const {
      req: { barangKeluarId, jumlahStok, produkId },
    } = params;

    const result = await prisma.detailBarangKeluar.create({
      data: {
        barangKeluarId,
        jumlahStok,
        produkId,
      },
      select: {
        id: true,
        jumlahStok: true,
        barangKeluarId: true,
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

    return toResponseBarangKeluarDetail(result);
  }

  // get status by id
  static async getStatusById(
    id: number,
  ): Promise<STATUS_INVENTORI_TYPE | null> {
    const result = await prisma.barangKeluar.findUnique({
      where: {
        id,
      },
      select: {
        status: true,
      },
    });

    if (!result) return null;

    return result.status as STATUS_INVENTORI_TYPE;
  }

  // update barang keluar
  static async updateBarangKeluar(params: {
    id: number;
    req: UpdateBarangKeluarDetailType;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const {
      req: { jumlahStok, produkId },
      id,
    } = params;

    const result = await prisma.detailBarangKeluar.update({
      where: {
        id,
      },
      data: {
        jumlahStok,
        produkId,
      },
      select: {
        id: true,
        jumlahStok: true,
        barangKeluarId: true,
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

    return toResponseBarangKeluarDetail(result);
  }

  // find by id
  static async findById(
    id: number,
  ): Promise<ResponseBarangKeluarDetailType | null> {
    // call db
    const result = await prisma.detailBarangKeluar.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        jumlahStok: true,
        barangKeluarId: true,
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

    return toResponseBarangKeluarDetail(result);
  }

  // find by id
  static async findManyByIds(
    ids: number[],
  ): Promise<ResponseBarangKeluarDetailType[] | null> {
    // call db
    const result = await prisma.detailBarangKeluar.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        jumlahStok: true,
        barangKeluarId: true,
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

    return result.map((item) => toResponseBarangKeluarDetail(item));
  }

  // delete by id
  static async deleteById(params: { id: number }): Promise<boolean> {
    const { id } = params;

    // call db
    const result = await prisma.detailBarangKeluar.delete({
      where: {
        id,
      },
    });

    // check result
    if (!result) return false;

    return true;
  }
}
