import { MetaType, STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { ResponseRiwayatStockOpnameType } from "./riwayatStockOpname.model";
import { ResponseStockOpnameDetailType } from "./stokOpnameDetail.model";

// STOCK OPNAME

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

// REQUEST

export type RequestCreateStockOpnameType = Pick<
  IStockOpnameType,
  "tanggalOpname"
> & {
  keterangan?: string;
};

export type RequestUpdateStockOpnameType =
  Partial<RequestCreateStockOpnameType>;

// SERVICE

export type ServiceCreateStockOpnameType = Pick<
  IStockOpnameType,
  "kodeReferensi" | "tanggalOpname" | "adminOpnameId"
> & {
  keterangan?: string;
};

export type ServiceUpdateStockOpnameType = Partial<
  Pick<IStockOpnameType, "tanggalOpname" | "keterangan" | "status">
>;

export interface ServicePostedStockOpnameType {
  stockOpnameId: number;
  verifiedById: number;
}

// RESPONSE

export interface ResponseStockOpnameType extends Omit<
  IStockOpnameType,
  "adminOpnameId" | "verifiedById"
> {
  adminOpname: Pick<IPenggunaInternalType, "id" | "nama" | "username">;
  verifiedBy: Pick<IPenggunaInternalType, "id" | "nama" | "username"> | null;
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

export type ResponseStatusStockOpnameType = Pick<IStockOpnameType, "status">;

export interface ResponseStockOpnameWithDetailType extends ResponseStockOpnameType {
  adminOpname: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  >;
  verifiedBy: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  > | null;
  riwayat: ResponseRiwayatStockOpnameType[];
}

export interface ResponseStockOpnameForCancelPostedType extends ResponseStockOpnameType {
  adminOpname: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  >;
  verifiedBy: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  > | null;
  riwayat: ResponseRiwayatStockOpnameType[];
  details: { produkId: number; stokSistem: number; stokMinimum: number }[];
}

export interface ResponseStockOpnameWithStatistikType extends ResponseStockOpnameType {
  adminOpname: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  >;
  verifiedBy: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  > | null;
  riwayat: ResponseRiwayatStockOpnameType[];
  totalProduk: number;
  totalItem: number;
  totalItemMinus: number;
  totalItemSurplus: number;
  totalNilaiMinus: number;
  totalNilaiSurplus: number;
  produkIdChooses: number[];
}
export interface ResponseDaftarProdukStockOpnameType {
  details: ResponseStockOpnameDetailType[];
  meta: MetaType;
}
