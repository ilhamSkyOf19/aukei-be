import prisma from "../libs/prisma";
import {
  ResponseAllPelangganType,
  ResponseAllProdukType,
  RequestSyncProdukType,
} from "../models/sync.model";
import path from "node:path";
import fs from "node:fs/promises";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "produk");

export class SyncService {
  // get all produk
  static async getProduk(
    req: RequestSyncProdukType,
  ): Promise<ResponseAllProdukType[]> {
    const { produk } = req;

    // 1. Ambil seluruh metadata produk dari server
    const result = await prisma.produk.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        kategoriId: true,
        kode: true,
        nama: true,
        img: true,
        imgHash: true,

        hargaBeliTerakhir: true,
        hargaJual: true,
        hargaModalRataRata: true,
        hargaPpn: true,

        stok: true,
        isiPerBox: true,
        stokMinimum: true,
        isActive: true,

        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    // 2. Buat Map produk lokal berdasarkan idServer
    const produkLokalMap = new Map(
      produk.map((item) => [item.idServer, item.imgHash]),
    );

    // 3. Cari produk baru atau gambar yang berubah
    const produkPerluSync = result.filter((item) => {
      // Produk belum tersedia di lokal
      if (!produkLokalMap.has(item.id)) {
        return true;
      }

      const imgHashLokal = produkLokalMap.get(item.id);

      // Hash gambar berbeda
      return imgHashLokal !== item.imgHash;
    });

    // 4. Konversi Decimal Prisma menjadi number
    return produkPerluSync.map((item) => ({
      ...item,
      hargaModalRataRata: Number(item.hargaModalRataRata),
      hargaPpn: Number(item.hargaPpn),
    }));
  }

  // DOWNLOAD GAMBAR PRODUK
  static async getProdukImage(filename: string): Promise<string | null> {
    // Validasi nama file agar tidak bisa mengakses direktori lain
    if (
      !filename ||
      filename !== path.basename(filename) ||
      !/^[a-zA-Z0-9._-]+$/.test(filename)
    ) {
      throw new Error("Nama file gambar tidak valid");
    }

    const filePath = path.resolve(UPLOAD_DIR, filename);

    try {
      await fs.access(filePath);
      return filePath;
    } catch {
      return null;
    }
  }
  static async getPelanggan(): Promise<ResponseAllPelangganType[] | null> {
    const result = await prisma.pelanggan.findMany({
      select: {
        id: true,
        nama: true,
        noWa: true,
        createdAt: true,
        updatedAt: true,
        isActive: true,
      },
    });

    return result;
  }
}
