import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface ResponseAllProduk {
  id: number;
  kategoriId: number;
  kode?: string | null;
  nama: string;
  img: string;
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

export interface ResponseAllPelanggan extends IPelangganType {}
