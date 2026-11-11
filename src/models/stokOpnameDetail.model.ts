import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  STATUS_DETAIL_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import { IProduk } from "./produk.model";

// STOCK OPNAME DETAIL

export interface IStockOpnameDetailType {
  id: number;
  stockOpnameId: number;
  produkId: number;
  stokSistem: number;
  stokFisik: number | null;
  selisih: number | null;
  status: STATUS_DETAIL_STOCK_OPNAME_TYPE;
  jenisPenyesuaian: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null;
  hargaModalSatuan: number | null;
  totalKerugian: number;
  keteranganPenyesuaian: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// REQUEST

export type RequestCreateStockOpnameDetailItemType = Pick<
  IStockOpnameDetailType,
  "produkId" | "stokFisik"
> & {
  stokFisik: number;
  jenisPenyesuaian?: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE;
  keteranganPenyesuaian?: string;
};

export interface RequestCreateStockOpnameDetailType {
  stockOpnameId: number;
  details: RequestCreateStockOpnameDetailItemType[];
}

export type RequestUpdateStockOpnameDetailType = Partial<
  Pick<
    IStockOpnameDetailType,
    "produkId" | "stokFisik" | "jenisPenyesuaian" | "keteranganPenyesuaian"
  >
>;

export type RequestFindStockOpnameDetailType = Pick<
  IStockOpnameDetailType,
  "id"
>;

// RESPONSE

export interface ResponseStockOpnameDetailType extends Omit<
  IStockOpnameDetailType,
  "produkId"
> {
  produk: Pick<IProduk, "id" | "kode" | "nama" | "hargaModalRataRata" | "img">;
}
