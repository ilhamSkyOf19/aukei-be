import { Prisma } from "../../generated/prisma/client";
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
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { barangKeluarId, produkId, jumlahStok, hargaModalSatuan } =
      params.req;

    const { tx } = params;

    const result = await (tx ?? prisma).$transaction(async (tx) => {
      //
      // create barang keluar
      //
      const result = await tx.detailBarangKeluar.create({
        data: {
          barangKeluarId,

          produkId,

          jumlahStok,

          hargaModalSatuan,
        },

        select: {
          produk: {
            select: {
              id: true,
              nama: true,
              kode: true,
              stok: true,
              isActive: true,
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

          id: true,
          jumlahStok: true,
          barangKeluarId: true,
          createdAt: true,
          updatedAt: true,
          hargaModalSatuan: true,
        },
      });

      //
      // update total nilai
      //
      await tx.barangKeluar.update({
        where: {
          id: barangKeluarId,
        },

        data: {
          totalNilai: {
            increment: jumlahStok * hargaModalSatuan,
          },
        },
      });

      return {
        ...result,

        hargaModalSatuan: Number(result.hargaModalSatuan),
      };
    });

    return toResponseBarangKeluarDetail({
      ...result,
      produk: {
        ...result.produk,
      },
    });
  }

  static async addManyBarangKeluar(params: {
    req: CreateBarangKeluarDetailType[];
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType[]> {
    const { req } = params;
    const { tx } = params;

    const results = await (tx ?? prisma).$transaction(async (tx) => {
      const response: ResponseBarangKeluarDetailType[] = [];

      for (const item of req) {
        const { barangKeluarId, produkId, jumlahStok, hargaModalSatuan } = item;

        //
        // create detail barang keluar
        //
        const result = await tx.detailBarangKeluar.create({
          data: {
            barangKeluarId,
            produkId,
            jumlahStok,
            hargaModalSatuan,
          },

          select: {
            produk: {
              select: {
                id: true,
                nama: true,
                kode: true,
                stok: true,
                isActive: true,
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

            id: true,
            jumlahStok: true,
            barangKeluarId: true,
            createdAt: true,
            updatedAt: true,
            hargaModalSatuan: true,
          },
        });

        //
        // update total nilai
        //
        await tx.barangKeluar.update({
          where: {
            id: barangKeluarId,
          },
          data: {
            totalNilai: {
              increment: jumlahStok * hargaModalSatuan,
            },
          },
        });

        response.push(
          toResponseBarangKeluarDetail({
            ...result,
            hargaModalSatuan: Number(result.hargaModalSatuan),
            produk: {
              ...result.produk,
            },
          }),
        );
      }

      return response;
    });

    return results;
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
    const { req, id } = params;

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
        ...req,
      },
      select: {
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
        hargaModalSatuan: true,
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

    return toResponseBarangKeluarDetail(result);
  }

  // find by id
  static async findManyByIds(
    ids: number[],
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType[] | null> {
    // call db
    const result = await (tx ?? prisma).detailBarangKeluar.findMany({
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
        hargaModalSatuan: true,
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
