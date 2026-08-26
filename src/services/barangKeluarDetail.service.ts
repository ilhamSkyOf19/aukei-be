import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";

import {
  CreateBarangKeluarDetailType,
  ResponseBarangKeluarDetailType,
  toResponseBarangKeluarDetail,
  UpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";

import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangKeluarDetailServices {
  // ============================================================
  // SELECT
  // ============================================================

  private static select = {
    id: true,
    jumlahStok: true,
    barangKeluarId: true,
    createdAt: true,
    updatedAt: true,
    hargaModalSatuan: true,

    produk: {
      select: {
        id: true,
        nama: true,
        kode: true,
        stok: true,
        isActive: true,
        isiPerBox: true,
        hargaModalRataRata: true,

        kategori: {
          select: {
            id: true,
            nama: true,
            keterangan: true,
          },
        },

        img: true,
      },
    },
  };

  // ============================================================
  // FORMAT RESPONSE
  // ============================================================

  private static toResponse(data: {
    id: number;
    jumlahStok: number;
    barangKeluarId: number;
    createdAt: Date;
    updatedAt: Date;
    hargaModalSatuan: unknown;
    produk: {
      id: number;
      nama: string;
      kode?: string | null;
      stok: number;
      isActive: boolean;
      isiPerBox: number;
      hargaModalRataRata: unknown;
      kategori: {
        id: number;
        nama: string;
        keterangan: string | null;
      };
      img: string;
    };
  }): ResponseBarangKeluarDetailType {
    return toResponseBarangKeluarDetail({
      ...data,

      hargaModalSatuan: Number(data.hargaModalSatuan),

      produk: {
        ...data.produk,

        hargaModalRataRata: Number(data.produk.hargaModalRataRata),
      },
    });
  }

  // ============================================================
  // ADD BARANG KELUAR
  // ============================================================
  //
  // Saat detail dibuat:
  //
  // - tidak mengambil HPP dari request
  // - tidak mengurangi stok
  // - tidak mengubah hargaModalRataRata
  //
  // HPP baru ditentukan ketika POSTED.
  //
  // ============================================================

  static async addBarangKeluar(params: {
    req: CreateBarangKeluarDetailType & { hargaModal: number };
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { barangKeluarId, produkId, jumlahStok, hargaModal } = params.req;

    if (jumlahStok <= 0) {
      throw new Error("Jumlah stok harus lebih dari 0");
    }

    const db = params.tx ?? prisma;

    const result = await db.detailBarangKeluar.create({
      data: {
        barangKeluarId,
        produkId,
        jumlahStok,

        /*
         * HPP belum diketahui secara final
         * sampai transaksi diposting.
         *
         * Database harus menerima null.
         */
        hargaModalSatuan: hargaModal,
      },

      select: this.select,
    });

    return this.toResponse(result);
  }

  // ============================================================
  // ADD MANY BARANG KELUAR
  // ============================================================

  static async addManyBarangKeluar(params: {
    req: CreateBarangKeluarDetailType[];
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType[]> {
    const { req, tx } = params;

    if (!req.length) {
      return [];
    }

    const db = tx ?? prisma;

    const response: ResponseBarangKeluarDetailType[] = [];

    for (const item of req) {
      if (item.jumlahStok <= 0) {
        throw new Error("Jumlah stok harus lebih dari 0");
      }

      const result = await db.detailBarangKeluar.create({
        data: {
          barangKeluarId: item.barangKeluarId,

          produkId: item.produkId,

          jumlahStok: item.jumlahStok,

          hargaModalSatuan: 0,
        },

        select: this.select,
      });

      response.push(this.toResponse(result));
    }

    return response;
  }

  // ============================================================
  // GET STATUS BY ID
  // ============================================================

  static async getStatusById(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<STATUS_INVENTORI_TYPE | null> {
    const result = await (tx ?? prisma).barangKeluar.findUnique({
      where: {
        id,
      },

      select: {
        status: true,
      },
    });

    if (!result) {
      return null;
    }

    return result.status as STATUS_INVENTORI_TYPE;
  }

  // ============================================================
  // UPDATE BARANG KELUAR DETAIL
  // ============================================================
  //
  // Hanya boleh dilakukan ketika DRAFT / REJECTED.
  //
  // hargaModalSatuan tidak boleh diubah dari request.
  //
  // ============================================================

  static async updateBarangKeluar(params: {
    id: number;
    req: UpdateBarangKeluarDetailType & { hargaModalRataRata?: number };
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { id, req } = params;

    if (req.jumlahStok !== undefined && req.jumlahStok <= 0) {
      throw new Error("Jumlah stok harus lebih dari 0");
    }

    const { produkId, jumlahStok, hargaModalRataRata } = req;

    const result = await prisma.detailBarangKeluar.update({
      where: {
        id,

        barangKeluar: {
          status: {
            in: [STATUS_INVENTORI_TYPE.DRAFT, STATUS_INVENTORI_TYPE.REJECTED],
          },
        },
      },

      data: {
        ...(produkId !== undefined && {
          produkId,
          hargaModalSatuan: hargaModalRataRata,
        }),

        ...(jumlahStok !== undefined && {
          jumlahStok,
        }),

        /*
         * Jangan pernah menerima:
         *
         * hargaModalSatuan
         *
         * dari request.
         *
         * HPP ditentukan ketika POSTED.
         */
      },

      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // ============================================================
  // UPDATE HPP SAAT POSTED
  // ============================================================
  //
  // Dipanggil oleh BarangKeluarServices.posted().
  //
  // hargaModalRataRata produk pada saat posting
  // disimpan sebagai snapshot ke detail.
  //
  // ============================================================

  static async updateHargaModalSatuan(params: {
    id: number;
    hargaModalSatuan: number;
    tx: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { id, hargaModalSatuan, tx } = params;

    const result = await tx.detailBarangKeluar.update({
      where: {
        id,
      },

      data: {
        hargaModalSatuan,
      },

      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // ============================================================
  // FIND BY ID
  // ============================================================

  static async findById(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType | null> {
    const result = await (tx ?? prisma).detailBarangKeluar.findUnique({
      where: {
        id,
      },

      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // ============================================================
  // FIND MANY BY IDS
  // ============================================================

  static async findManyByIds(
    ids: number[],
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType[] | null> {
    if (!ids.length) {
      return [];
    }

    const result = await (tx ?? prisma).detailBarangKeluar.findMany({
      where: {
        id: {
          in: ids,
        },
      },

      select: this.select,
    });

    if (!result) {
      return null;
    }

    return result.map((item) => this.toResponse(item));
  }

  // ============================================================
  // FIND BY BARANG KELUAR
  // ============================================================

  static async findByBarangKeluarId(
    barangKeluarId: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType[]> {
    const result = await (tx ?? prisma).detailBarangKeluar.findMany({
      where: {
        barangKeluarId,
      },

      select: this.select,

      orderBy: {
        id: "asc",
      },
    });

    return result.map((item) => this.toResponse(item));
  }

  // ============================================================
  // DELETE BY ID
  // ============================================================
  //
  // Hanya menghapus detail.
  //
  // totalNilai dihitung ulang dari seluruh detail
  // oleh service/controller barang keluar.
  //
  // ============================================================

  static async deleteById(params: {
    id: number;
    tx?: Prisma.TransactionClient;
  }): Promise<boolean> {
    const { id, tx } = params;

    const db = tx ?? prisma;

    const result = await db.detailBarangKeluar.delete({
      where: {
        id,
      },
    });

    return Boolean(result);
  }
}
