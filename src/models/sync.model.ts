import { IPelangganType } from "./pelanggan.model";

export interface IResponseAllProdukType {
  id: number;
  kategoriId: number;
  kode?: string | null;
  nama: string;
  img: string | null;
  imgHash: string | null;
  hargaBeliTerakhir: number;
  hargaJual: number;
  hargaModalRataRata: number;
  hargaPpn: number;
  stok: number;
  isiPerBox: number;
  stokMinimum: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type ResponseAllProdukType = IResponseAllProdukType;

export type ResponseAllPelangganType = IPelangganType;

export interface RequestSyncProdukType {
  produk: {
    idServer: number;
    imgHash: string | null;
  }[];
}
