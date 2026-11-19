import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { IBarangKeluarDetailType } from "./barangKeluarDetail.model";
import { IJenisKeluarType } from "./jenisKeluar.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface IBarangKeluarType {
  id: number;
  kodeReferensi: string;
  tanggalKeluar: Date;
  keterangan: string | null;
  detailBarangKeluars: Omit<IBarangKeluarDetailType, "barangKeluarId">[];
  jenisKeluar: Pick<IJenisKeluarType, "id" | "nama">;
  status: STATUS_INVENTORI_TYPE;
  totalNilai: number;
  author?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "isActive" | "username"
  > | null;
  postedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateBarangKeluarType = Pick<
  IBarangKeluarType,
  "tanggalKeluar"
> & {
  keterangan?: string;
  jenisKeluarId: number;
};

export type RequestUpdateBarangKeluarType =
  Partial<RequestCreateBarangKeluarType>;

export type ServiceCreateBarangKeluarType = Pick<
  IBarangKeluarType,
  "tanggalKeluar"
> & {
  kodeReferensi?: string;
  keterangan?: string;
  jenisKeluarId: number;
};

export type ServiceUpdateBarangKeluarType = Partial<
  Omit<ServiceCreateBarangKeluarType, "kodeReferensi">
>;

export type ResponseBarangKeluarType = Omit<
  IBarangKeluarType,
  "detailBarangKeluars"
>;

export interface ResponseBarangKeluarWithMetaType {
  data: (ResponseBarangKeluarType & {
    tanggalDiajukan?: Date | null;
    countDetailBarangKeluar: number;
  })[];
  meta: MetaType;
}

export interface ResponseBarangKeluarWithDetailType extends ResponseBarangKeluarType {
  totalBarangKeluar: number;
  jumlahStokKeluar: number;
  produkIdChooses?: number[];
  ownerAuthor?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role"
  > | null;
  tanggalDiajukan?: Date | null;
}

export interface ResponseBarangKeluarWithDaftarProdukType extends ResponseBarangKeluarType {
  detailBarangKeluars: Array<
    Omit<IBarangKeluarDetailType, "barangKeluarId" | "stokMinimum"> & {
      stokMinimum?: number;
    }
  >;
  ownerAuthor?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role"
  > | null;
  tanggalDiajukan?: Date | null;
}

export type ServicePostedBarangKeluarType = {
  barangKeluarId: number;
  produks: {
    id: number;
    stok: number;
    barangKeluarDetailId: number;
  }[];
  status: STATUS_INVENTORI_TYPE;
};
