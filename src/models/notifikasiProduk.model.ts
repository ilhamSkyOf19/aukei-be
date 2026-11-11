import {
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  MetaType,
} from "../types/constant.types";
import { IProduk } from "./produk.model";

export interface INotifikasiProdukType {
  id: number;
  produk: Pick<IProduk, "id" | "nama" | "kode" | "img" | "kategori" | "stok">;
  jenisNotifikasiProduk: JENIS_NOTIFIKASI_PRODUK_TYPE;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServicePushNotifikasiProdukType {
  produkId: number;
  stokCurrent: number;
  stokMinimum: number;
}

export interface ResponseNotifikasiProdukWithMetaType {
  data: INotifikasiProdukType[];
  meta: MetaType;
}
