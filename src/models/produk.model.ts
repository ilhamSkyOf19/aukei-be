import { MetaType } from "../types/constant.types";
import { IKategoriProdukType } from "./kategoriProduk.model";

export interface IProduk {
  id: number;
  nama: string;
  kategori: Pick<IKategoriProdukType, "id" | "nama" | "keterangan">;
  kode: string;
  hargaBeli: number;
  hargaJual: number;
  stok: number;
  isiPerBox: number;
  stokMinimum: number;
  isActive: boolean;
  img: string;
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateProdukType extends Pick<
  IProduk,
  | "nama"
  | "kode"
  | "hargaBeli"
  | "hargaJual"
  | "stok"
  | "isiPerBox"
  | "stokMinimum"
> {
  kategoriId: number;
}

// update
export interface UpdateProdukType extends Partial<
  Omit<CreateProdukType, "stok">
> {}

// response
export interface ProdukResponseType extends IProduk {}

// to response
export const toProdukResponse = (
  produk: ProdukResponseType,
): ProdukResponseType => produk;

// response with meta
export interface ResponseProdukWithMetaType {
  meta: MetaType;
  data: ProdukResponseType[];
}

// update status
export interface UpdateStatusType {
  status: boolean;
}

// resposne for choose
export interface ResponseProdukForChooseType {
  id: number;
  nama: string;
  kode: string;
  img: string;
  hargaBeliTerakhir: number;
}

// response produk for kasir
export interface ResponseProdukForKasirType extends Pick<
  IProduk,
  "id" | "nama" | "kode" | "hargaJual" | "stok" | "img"
> {
  hargaJualTerakhirTransaksi?: number;
}

// response for kasir with meta
export interface ResponseProdukForKasirWithMetaType {
  meta: MetaType;
  data: ResponseProdukForKasirType[];
}
