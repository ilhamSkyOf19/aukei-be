import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface IPengajuanBarangType {
  id: number;
  keterangan: string;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "role">;
  barangMasukId?: number | null;
  barangKeluarId?: number | null;
  status: STATUS_INVENTORI_TYPE;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreatePengajuanBarangType = {
  barangMasukId?: number;
  barangKeluarId?: number;
  keterangan?: string;
};

export type RequestVerifikasiPengajuanBarangType = {
  barangMasukId?: number;
  barangKeluarId?: number;
  status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
  keterangan?: string;
};

export type RequestCancelVerifikasiPengajuanBarangType = {
  barangMasukId?: number;
  barangKeluarId?: number;
};

export type ResponsePengajuanBarangType = IPengajuanBarangType;

export interface ResponsePengajuanBarangWithMetaType {
  data: Omit<ResponsePengajuanBarangType, "barangMasukId" | "barangKeluarId">[];
  meta: MetaType;
}
