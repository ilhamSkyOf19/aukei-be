import { MetaType } from "../types/constant.types";
import { IBarangKeluarDetailType } from "./barangKeluarDetail.model";
import { IJenisKeluarType } from "./jenisKeluar.model";

export interface IBarangKeluarType {
  id: number;
  kodeReferensi: string;
  tanggalKeluar: Date;
  keterangan: string | null;
  detailBarangKeluars: Omit<IBarangKeluarDetailType, "barangKeluarId">[];
  jenisKeluar: Pick<IJenisKeluarType, "id" | "nama">;
  createdAt: Date;
  updatedAt: Date;
}

// create rquest
export interface CreateBarangKeluarForRequestType extends Pick<
  IBarangKeluarType,
  "tanggalKeluar"
> {
  keterangan?: string;
  jenisKeluarId: number;
}

// updatfe rquest2
export interface UpdateBarangKeluarForRequestType extends Partial<CreateBarangKeluarForRequestType> {}

// create
export interface CreateBarangKeluarType extends Pick<
  IBarangKeluarType,
  "kodeReferensi" | "tanggalKeluar"
> {
  keterangan?: string;
  jenisKeluarId: number;
}

// update
export interface UpdateBarangKeluarType extends Partial<
  Omit<CreateBarangKeluarType, "kodeReferensi">
> {}

// response
export interface ResponseBarangKeluarType extends Omit<
  IBarangKeluarType,
  "detailBarangKeluars"
> {}

// to response
export const toResponseBarangKeluar = (
  barangKeluar: ResponseBarangKeluarType,
): ResponseBarangKeluarType => barangKeluar;

// response with meta
export interface ResponseBarangKeluarWithMetaType {
  data: (ResponseBarangKeluarType & {
    countDetailBarangKeluar: number;
  })[];
  meta: MetaType;
}

// find by id
export interface ResponseBarangKeluarWithDetailType extends ResponseBarangKeluarType {
  detailBarangKeluars: Omit<IBarangKeluarDetailType, "barangKeluarId">[];
}

// to response detail
export const toResponseBarangKeluarDetail = (
  barangKeluar: ResponseBarangKeluarWithDetailType,
): ResponseBarangKeluarWithDetailType => barangKeluar;
