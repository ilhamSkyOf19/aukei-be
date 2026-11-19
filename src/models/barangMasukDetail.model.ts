import { MetaType } from "../types/constant.types";
import { IProduk } from "./produk.model";

export interface IBarangMasukDetailType {
  id: number;
  barangMasukId: number;
  produk: Pick<
    IProduk,
    | "id"
    | "nama"
    | "kode"
    | "kategori"
    | "img"
    | "hargaBeli"
    | "isiPerBox"
    | "stok"
  >;
  jumlahBox: number;
  jumlahStok: number;
  hargaBeli: number;
  isiPerBox: number;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateBarangMasukDetailType = Pick<
  IBarangMasukDetailType,
  "barangMasukId"
> & {
  hargaBeli?: number;
  jumlahBox?: number;
  jumlahStok?: number;
  produkId: number[];
};

export type RequestUpdateBarangMasukDetailType = Partial<
  Omit<RequestCreateBarangMasukDetailType, "barangMasukId" | "produkId">
> & {
  produkId?: number;
};

export type ResponseBarangMasukDetailType = IBarangMasukDetailType;

export interface ResponseBarangMasukDaftarProdukWithMetaType {
  detailBarangMasuks: Array<
    Omit<IBarangMasukDetailType, "barangMasukId"> & {
      stokMinimum?: number;
    }
  >;
  meta: MetaType;
}
