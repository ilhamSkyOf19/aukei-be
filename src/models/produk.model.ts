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
export interface UpdateProdukType extends Partial<CreateProdukType> {}

// response
export interface ProdukResponseType extends IProduk {}

// to response
export const toProdukResponse = (produk: IProduk): ProdukResponseType => produk;

// response with meta
export interface ResponseProdukWithMetaType {
  meta: MetaType;
  data: ProdukResponseType[];
}

// to response with meta
export const toResponseProdukWithMeta = (
  data: ProdukResponseType[],
  meta: MetaType,
): ResponseProdukWithMetaType => ({ meta, data });
