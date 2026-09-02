import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  MetaType,
  STATUS_DETAIL_STOCK_OPNAME_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { IProduk } from "./produk.model";
import { ResponseRiwayatStockOpnameType } from "./riwayatStockOpname.model";
import { ResponseStockOpnameDetailType } from "./stokOpnameDetail.model";

// ==================================================
// STOCK OPNAME
// ==================================================

export interface IStockOpnameType {
  id: number;

  kodeReferensi: string;

  tanggalOpname: Date;

  keterangan: string | null;

  status: STATUS_STOCK_OPNAME_TYPE;

  adminOpnameId: number;

  verifiedById: number | null;

  verifiedAt: Date | null;

  alasanReject: string | null;

  createdAt: Date;

  updatedAt: Date;
}

// ==================================================
// CREATE STOCK OPNAME
// ==================================================

export interface CreateStockOpnameType {
  kodeReferensi: string;

  tanggalOpname: Date;

  keterangan?: string;

  adminOpnameId: number;
}

// ==================================================
// RESPONSE STOCK OPNAME
// ==================================================

export interface ResponseStockOpnameType extends Omit<
  IStockOpnameType,
  "adminOpnameId" | "verifiedById"
> {
  adminOpname: Pick<IPenggunaInternalType, "id" | "nama" | "username">;

  verifiedBy: Pick<IPenggunaInternalType, "id" | "nama" | "username"> | null;
}

export interface UpdateStockOpnameType {
  tanggalOpname?: Date;

  keterangan?: string;

  status?: STATUS_STOCK_OPNAME_TYPE;
}

export interface ResponseStockOpnameWithMetaType {
  data: ResponseStockOpnameType[];

  statistik: {
    totalSurplusBersih: number;

    totalKerugianStockOpname: number;

    totalNilaiSurplusStockOpname: number;

    kerugianStockOpnameBersih: number;
  };

  meta: MetaType;
}

// ==================================================
// CREATE STOCK OPNAME FOR REQUEST
// ==================================================

export interface CreateStockOpnameForRequestType {
  tanggalOpname: Date;

  keterangan?: string;
}

// ==================================================
// UPDATE STOCK OPNAME FOR REQUEST
// ==================================================

export interface UpdateStockOpnameForRequestType {
  tanggalOpname?: Date;

  keterangan?: string;
}

// ==================================================
// RESPONSE STATUS STOCK OPNAME
// ==================================================

export interface ResponseStatusStockOpnameType {
  status: STATUS_STOCK_OPNAME_TYPE;
}

export interface ResponseStockOpnameWithDetailType extends ResponseStockOpnameType {
  adminOpname: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  >;

  verifiedBy: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  > | null;

  details: ResponseStockOpnameDetailType[];

  riwayat: ResponseRiwayatStockOpnameType[];
}

export interface PostedStockOpnameForServiceType {
  stockOpnameId: number;

  verifiedById: number;
}
