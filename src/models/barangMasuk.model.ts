import { MetaType, STATUS_BARANG_MASUK_TYPE } from "../types/constant.types";
import { IBarangMasukDetailType } from "./barangMasukDetail.model";

export interface IBarangMasukType {
  id: number;
  kodeReferensi: string;
  tanggalMasuk: Date;
  keterangan: string | null;
  status: STATUS_BARANG_MASUK_TYPE;
  detailBarangMasuks: Omit<IBarangMasukDetailType, "barangMasukId">[];
  createdAt: Date;
  updatedAt: Date;
}

// create rquest
export interface CreateBarangMasukForRequestType extends Pick<
  IBarangMasukType,
  "tanggalMasuk"
> {
  keterangan?: string;
}

// updatfe rquest
export interface UpdateBarangMasukForRequestType extends Partial<CreateBarangMasukForRequestType> {}

// create
export interface CreateBarangMasukType extends Pick<
  IBarangMasukType,
  "kodeReferensi" | "tanggalMasuk"
> {
  keterangan?: string;
}

// update
export interface UpdateBarangMasukType extends Partial<
  Omit<CreateBarangMasukType, "kodeReferensi">
> {}

// response
export interface ResponseBarangMasukType extends Omit<
  IBarangMasukType,
  "detailBarangMasuks"
> {}

// to response
export const toResponseBarangMasuk = (
  barangMasuk: ResponseBarangMasukType,
): ResponseBarangMasukType => barangMasuk;

// response with meta
export interface ResponseBarangMasukWithMetaType {
  data: (ResponseBarangMasukType & {
    countDetailBarangMasuk: number;
  })[];
  meta: MetaType;
}

// find by id
export interface ResponseBarangMasukWithDetailType extends ResponseBarangMasukType {
  detailBarangMasuks: Omit<IBarangMasukDetailType, "barangMasukId">[];
}

// to response detail
export const toResponseBarangMasukWithDetail = (
  barangMasuk: ResponseBarangMasukWithDetailType,
): ResponseBarangMasukWithDetailType => barangMasuk;

// posted
// export interface PostedType {
//   barangMasukId: number;
//   barangMasukDetailIds: number[];
// }

// posted for service
export interface PostedForServiceType {
  barangMasukId: number;
  produks: {
    id: number;
    stok: number;
  }[];
}
