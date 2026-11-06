import prisma from "../libs/prisma";
import { ResponseAllPelanggan, ResponseAllProduk } from "../models/sync.model";

export class SyncService {
  // get all produk
  static async getProduk(): Promise<ResponseAllProduk[] | null> {
    const result = await prisma.produk.findMany({
      select: {
        id: true,
        kategoriId: true,
        kode: true,
        nama: true,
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
        img: true,
      },
    });

    return result.map((item) => ({
      ...item,
      hargaModalRataRata: Number(item.hargaModalRataRata),
      hargaPpn: Number(item.hargaPpn),
    }));
  }

  static async getPelanggan(): Promise<ResponseAllPelanggan[] | null> {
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
