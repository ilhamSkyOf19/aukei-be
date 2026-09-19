// ==================================================
// STOCK OPNAME DETAIL
// ==================================================

import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  STATUS_DETAIL_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import { IProduk } from "./produk.model";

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
// ==================================================
// CREATE STOCK OPNAME DETAIL
// ==================================================

export type CreateStockOpnameDetailItemType = {
  produkId: number;
  stokFisik: number;
  jenisPenyesuaian?: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE;
  keteranganPenyesuaian?: string;
};

export type CreateStockOpnameDetailArrayType = {
  stockOpnameId: number;
  details: CreateStockOpnameDetailItemType[];
};

// ==================================================
// UPDATE STOCK OPNAME DETAIL
// ==================================================

export interface UpdateStockOpnameDetailType {
  produkId?: number;
  stokFisik?: number;
  jenisPenyesuaian?: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE;
  keteranganPenyesuaian?: string | null;
}
// ==================================================
// RESPONSE STOCK OPNAME DETAIL
// ==================================================

export interface ResponseStockOpnameDetailType extends Omit<
  IStockOpnameDetailType,
  "produkId"
> {
  produk: Pick<IProduk, "id" | "kode" | "nama" | "hargaModalRataRata" | "img">;
}

// ==================================================
// FIND STOCK OPNAME DETAIL
// ==================================================

export interface FindStockOpnameDetailType {
  id: number;
}
