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

// create
export interface CreateProdukType extends Pick<
  IProduk,
  "nama" | "kode" | "hargaBeli" | "hargaJual" | "isiPerBox" | "stokMinimum"
> {
  kategoriId: number;
}

// update
export interface UpdateProdukType extends Partial<CreateProdukType> {
  hargaModalRataRata?: number;
}

export type ResponseUpdateHargaPpnType = {
  updated: number;
};
// response
export interface ProdukResponseType extends IProduk {}

// to response
export const toProdukResponse = (
  produk: ProdukResponseType,
): ProdukResponseType => produk;

// response with meta
export interface ResponseProdukWithMetaType {
  meta: MetaType;
  data: Array<ProdukResponseType>;
}

// update status
export interface UpdateStatusType {
  status: boolean;
}

// resposne for choose
export interface ResponseProdukForChooseType {
  id: number;
  nama: string;
  kode?: string | null;
  kategori: string;
  img: string;
  stok: number;
  hargaBeliTerakhir: number;
  hargaModalRataRata: number;
}

export interface ResponseProdukForChooseWithMetaType {
  meta: MetaType & {
    hasNextPage: boolean;
  };
  data: ResponseProdukForChooseType[];
}

// response produk for kasir
interface ResponseProdukForKasirType extends Pick<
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
> {
  hargaJualTerakhirTransaksi?: number;
}

// response for kasir with meta
export interface ResponseProdukForKasirWithMetaType {
  meta: MetaType;
  data: ResponseProdukForKasirType[];
}

export enum STATUS_PERGERAKAN {
  CEPAT = "CEPAT",
  NORMAL = "NORMAL",
  LAMBAT = "LAMBAT",
}

export interface ResponsePantauStokWithMetaType {
  meta: MetaType;
  data: Array<
    ProdukResponseType & {
      restockTerakhir: Date | null;

      statusPergerakan: STATUS_PERGERAKAN | null;
    }
  >;
}

export interface ResponseGetModalType {
  totalModal: number;
  totalStok: number;
}
