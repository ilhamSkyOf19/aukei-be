import { JENIS_NOTIFIKASI_PRODUK_TYPE } from "../types/constant.types";
import { IProduk } from "./produk.model";

export interface INotifikasiProdukType {
  id: number;
  produk: Pick<IProduk, "id" | "nama" | "kode">;
  jenisNotifikasiProduk: JENIS_NOTIFIKASI_PRODUK_TYPE;
  stok: number;
  createdAt: Date;
  updatedAt: Date;
}

// create notifikasi
export interface CreateNotifikasiProdukType extends Omit<
  INotifikasiProdukType,
  "id" | "createdAt" | "updatedAt" | "produk"
> {
  produkId: number;
}

// response
export interface ResponseNotifikasiProdukType extends INotifikasiProdukType {}

// to response
export const toResponseNotifikasiProdukType = (
  notifikasi: ResponseNotifikasiProdukType,
): ResponseNotifikasiProdukType => notifikasi;
