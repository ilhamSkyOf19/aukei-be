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

export type RequestCreateBarangMasukType = Pick<
  IBarangMasukType,
  "tanggalMasuk"
> & {
  keterangan?: string;
};

export type RequestUpdateBarangMasukType =
  Partial<RequestCreateBarangMasukType>;

export type ServiceCreateBarangMasukType = Pick<
  IBarangMasukType,
  "tanggalMasuk"
> & {
  keterangan?: string;
  kodeReferensi?: string;
};

export type ServiceUpdateBarangMasukType = Partial<
  Omit<ServiceCreateBarangMasukType, "kodeReferensi">
>;

export type ResponseBarangMasukType = Omit<
  IBarangMasukType,
  "detailBarangMasuks"
>;

export interface ResponseBarangMasukWithMetaType {
  data: Array<
    ResponseBarangMasukType & {
      countDetailBarangMasuk: number;
      tanggalDiajukan?: Date | null;
    }
  >;
  meta: MetaType;
}

export interface ResponseBarangMasukWithDetailType extends Omit<
  ResponseBarangMasukType,
  "detailBarangMasuks"
> {
  totalBarangMasuk: number;
  totalBox: number;
  totalPcs: number;
  produkIdChooses?: number[];
  ownerAuthor?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role"
  > | null;
  tanggalDiajukan?: Date | null;
}

export interface ResponseBarangMasukForInvoiceType extends Omit<
  ResponseBarangMasukType,
  "detailBarangMasuks"
> {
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

export interface ResponseBarangMasukWithDaftarProdukType extends Pick<
  ResponseBarangMasukType,
  "status" | "postedAt" | "updatedAt"
> {
  produkDetails: Array<{
    produkId: number;
    currentStok: number;
    stokMinimum: number;
  }>;
}

export interface ResponseBarangMasukDaftarProdukWithMetaType {
  detailBarangMasuks: Array<
    Omit<IBarangMasukDetailType, "barangMasukId"> & {
      stokMinimum?: number;
    }
  >;
  meta: MetaType;
}

export interface ServicePostedBarangMasukType {
  barangMasukId: number;
  status: STATUS_INVENTORI_TYPE;
}
