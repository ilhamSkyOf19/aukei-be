import prisma from "../libs/prisma";
import {
  ResponsePengajuanBarangType,
  toResponsePengajuanBarangType,
} from "../models/pengajuanBarang.model";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

export class PengajuanBarangServices {
  static async pengajuan(params: {
    authorId: number;
    barangMasukId?: number;
    barangKeluarId?: number;
    keterangan: string;
  }): Promise<ResponsePengajuanBarangType | null> {
    // get params
    const { barangKeluarId, barangMasukId, authorId, keterangan } = params;

    // prisma
    const result = await prisma.riwayatPengajuanBarang.create({
      data: {
        keterangan,
        barangMasukId,
        barangKeluarId,
        authorId,
      },
      select: {
        id: true,
        keterangan: true,
        barangMasuk: {
          select: {
            id: true,
            status: true,
          },
        },
        barangKeluar: {
          select: {
            id: true,
            status: true,
          },
        },
        author: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    // status
    const status =
      (result.barangKeluar?.status || result.barangMasuk?.status) ?? "PENDING";

    return toResponsePengajuanBarangType({
      ...result,
      barangMasukId: result.barangMasuk?.id,
      barangKeluarId: result.barangKeluar?.id,
      status,
      author: {
        ...result.author,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  //   rejected
  static async rejected(params: {
    authorId: number;
    barangMasukId?: number;
    barangKeluarId?: number;
    keterangan: string;
  }): Promise<ResponsePengajuanBarangType | null> {
    // get params
    const { barangKeluarId, barangMasukId, authorId, keterangan } = params;

    // prisma
    const result = await prisma.riwayatPengajuanBarang.create({
      data: {
        keterangan,
        barangMasukId,
        barangKeluarId,
        authorId,
      },
      select: {
        id: true,
        keterangan: true,
        barangMasuk: {
          select: {
            id: true,
            status: true,
          },
        },
        barangKeluar: {
          select: {
            id: true,
            status: true,
          },
        },
        author: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    // status
    const status =
      (result.barangKeluar?.status || result.barangMasuk?.status) ?? "PENDING";

    return toResponsePengajuanBarangType({
      ...result,
      barangMasukId: result.barangMasuk?.id,
      barangKeluarId: result.barangKeluar?.id,
      status,
      author: {
        ...result.author,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    });
  }
}
