// models/barangMasuk.model.ts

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

// ============================================================
// CREATE REQUEST
// ============================================================

export interface CreateBarangMasukForRequestType extends Pick<
  IBarangMasukType,
  "tanggalMasuk"
> {
  keterangan?: string;
}

// ============================================================
// UPDATE REQUEST
// ============================================================

export interface UpdateBarangMasukForRequestType extends Partial<CreateBarangMasukForRequestType> {}

// ============================================================
// CREATE SERVICE
// ============================================================

export interface CreateBarangMasukType extends Pick<
  IBarangMasukType,
  "tanggalMasuk"
> {
  keterangan?: string;
  kodeReferensi?: string;
}

// ============================================================
// UPDATE SERVICE
// ============================================================

export interface UpdateBarangMasukType extends Partial<
  Omit<CreateBarangMasukType, "kodeReferensi">
> {}

// ============================================================
// RESPONSE
// ============================================================

export interface ResponseBarangMasukType extends Omit<
  IBarangMasukType,
  "detailBarangMasuks" | "totalNilai"
> {
  totalNilai: number;
}

// ============================================================
// TO RESPONSE
// ============================================================

export const toResponseBarangMasuk = (
  barangMasuk: ResponseBarangMasukType,
): ResponseBarangMasukType => barangMasuk;

// ============================================================
// RESPONSE WITH META
// ============================================================

export interface ResponseBarangMasukWithMetaType {
  data: Array<
    ResponseBarangMasukType & {
      countDetailBarangMasuk: number;
      tanggalDiajukan?: Date | null;
    }
  >;

  meta: MetaType;
}

// ============================================================
// RESPONSE WITH DETAIL
// ============================================================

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

// ============================================================
// TO RESPONSE DETAIL
// ============================================================

export const toResponseBarangMasukWithDetail = (
  barangMasuk: ResponseBarangMasukWithDetailType,
): ResponseBarangMasukWithDetailType => barangMasuk;

// ============================================================
// POSTED SERVICE
// ============================================================
//
// Tidak lagi menerima:
// - barangMasukDetails
// - jumlahStok
// - sisaStok
// - stok dari request
// - hargaBeliTerakhir dari request
//
// Semua data costing dan stok diambil dari database oleh service.
//
// Status tetap dikirim karena merupakan bagian dari lifecycle
// BarangMasuk.
//
// ============================================================

export interface PostedBarangMasukForServiceType {
  barangMasukId: number;
  status: STATUS_INVENTORI_TYPE;
}
