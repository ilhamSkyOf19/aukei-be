import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { IBarangMasukDetailType } from "./barangMasukDetail.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface IBarangMasukType {
  id: number;
  kodeReferensi: string;
  tanggalMasuk: Date;
  keterangan: string | null;
  status: STATUS_INVENTORI_TYPE;

  detailBarangMasuks: Omit<IBarangMasukDetailType, "barangMasukId">[];

  totalNilai: number;

  postedAt?: Date | null;

  author?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "isActive"
  > | null;

  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBarangMasukForRequestType extends Pick<
  IBarangMasukType,
  "tanggalMasuk"
> {
  keterangan?: string;
}

export interface UpdateBarangMasukForRequestType extends Partial<CreateBarangMasukForRequestType> {}

export interface CreateBarangMasukType extends Pick<
  IBarangMasukType,
  "tanggalMasuk"
> {
  keterangan?: string;
  kodeReferensi?: string;
}

export interface UpdateBarangMasukType extends Partial<
  Omit<CreateBarangMasukType, "kodeReferensi">
> {}

export interface ResponseBarangMasukType extends Omit<
  IBarangMasukType,
  "detailBarangMasuks" | "totalNilai"
> {
  totalNilai: number;
}

export const toResponseBarangMasuk = (
  barangMasuk: ResponseBarangMasukType,
): ResponseBarangMasukType => barangMasuk;

export interface ResponseBarangMasukWithMetaType {
  data: Array<
    ResponseBarangMasukType & {
      countDetailBarangMasuk: number;
      tanggalDiajukan?: Date | null;
    }
  >;

  meta: MetaType;
}

export interface ResponseBarangMasukWithDetailType extends ResponseBarangMasukType {
  detailBarangMasuks: Array<
    Omit<IBarangMasukDetailType, "barangMasukId"> & {
      stokMinimum?: number;
    }
  >;

  ownerAuthor?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role"
  > | null;

  tanggalDiajukan?: Date | null;
}

export const toResponseBarangMasukWithDetail = (
  barangMasuk: ResponseBarangMasukWithDetailType,
): ResponseBarangMasukWithDetailType => barangMasuk;

//
//
//
//

export interface PostedBarangMasukForServiceType {
  barangMasukId: number;
  status: STATUS_INVENTORI_TYPE;
}
