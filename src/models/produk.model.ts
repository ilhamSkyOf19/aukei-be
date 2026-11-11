import { MetaType } from "../types/constant.types";
import { IKategoriProdukType } from "./kategoriProduk.model";

export interface IProduk {
  id: number;
  nama: string;
  kategori: Pick<IKategoriProdukType, "id" | "nama" | "keterangan">;
  kode?: string | null;
  hargaBeli: number;
  hargaJual: number;
  stok: number;
  isiPerBox: number;
  stokMinimum: number;
  isActive: boolean;
  hargaModalRataRata: number;
  img: string;
  createdAt: Date;
  updatedAt: Date;
  hargaPpn: number;
}

export type RequestCreateProdukType = Pick<
  IProduk,
  "nama" | "kode" | "hargaBeli" | "hargaJual" | "isiPerBox" | "stokMinimum"
> & {
  kategoriId: number;
};

export type RequestUpdateProdukType = Partial<RequestCreateProdukType> & {
  hargaModalRataRata?: number;
};

export type ResponseUpdateHargaPpnProdukType = {
  updated: number;
};

export type ResponseProdukType = IProduk;

export interface ResponseProdukWithMetaType {
  meta: MetaType;
  data: ResponseProdukType[];
}

export type RequestUpdateStatusProdukType = {
  status: boolean;
};

export interface ResponseProdukOptionType {
  id: number;
  nama: string;
  kode?: string | null;
  kategori: string;
  img: string;
  stok: number;
  hargaBeliTerakhir: number;
  hargaModalRataRata: number;
}

export interface ResponseProdukOptionWithMetaType {
  meta: MetaType & {
    hasNextPage: boolean;
  };
  data: ResponseProdukOptionType[];
}

export type ResponseProdukKasirType = Pick<
  IProduk,
  | "id"
  | "nama"
  | "kode"
  | "hargaJual"
  | "stok"
  | "img"
  | "kategori"
  | "hargaModalRataRata"
  | "hargaPpn"
> & {
  hargaJualTerakhirTransaksi?: number;
};

export interface ResponseProdukKasirWithMetaType {
  meta: MetaType;
  data: ResponseProdukKasirType[];
}

export enum STATUS_PERGERAKAN {
  CEPAT = "CEPAT",
  NORMAL = "NORMAL",
  LAMBAT = "LAMBAT",
}

export interface ResponsePantauStokWithMetaType {
  meta: MetaType;
  data: Array<
    ResponseProdukType & {
      restockTerakhir: Date | null;
      statusPergerakan: STATUS_PERGERAKAN | null;
    }
  >;
}

export interface ResponseGetModalType {
  totalModal: number;
  totalStok: number;
}

export interface ResponseGenerateImgHashType {
  totalData: number;
  totalBerhasil: number;
  totalGagal: number;
  totalDilewati: number;
  errors: {
    id: number;
    nama: string;
    img: string;
    message: string;
  }[];
}
