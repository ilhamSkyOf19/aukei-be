import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { IBarangMasukDetailType } from "./barangMasukDetail.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

interface IBarangMasukType {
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
  "tanggalMasuk"
> {
  keterangan?: string;
  kodeReferensi?: string;
}

// update
export interface UpdateBarangMasukType extends Partial<
  Omit<CreateBarangMasukType, "kodeReferensi">
> {}

// response
export interface ResponseBarangMasukType extends Omit<
  IBarangMasukType,
  "detailBarangMasuks" | "totalNilai"
> {
  totalNilai: number;
}

// to response
export const toResponseBarangMasuk = (
  barangMasuk: ResponseBarangMasukType,
): ResponseBarangMasukType => barangMasuk;

// response with meta
export interface ResponseBarangMasukWithMetaType {
  data: (ResponseBarangMasukType & {
    countDetailBarangMasuk: number;
    tanggalDiajukan?: Date | null;
  })[];
  meta: MetaType;
}

// find by id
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

// to response detail
export const toResponseBarangMasukWithDetail = (
  barangMasuk: ResponseBarangMasukWithDetailType,
): ResponseBarangMasukWithDetailType => barangMasuk;

// posted for service
export interface PostedBarangMasukForServiceType {
  barangMasukId: number;
  barangMasukDetails: Pick<IBarangMasukDetailType, "id" | "jumlahStok">[];
  produks: {
    id: number;
    stok: number;
    hargaBeliTerakhir: number;
  }[];
  status: STATUS_INVENTORI_TYPE;
}
