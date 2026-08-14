import { MetaType, RETURN_STATUS } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface CreateRiwayatPengajuanReturnType {
  keterangan: string;
  authorId: number;
  returnTransactionId: number;
  status: RETURN_STATUS;
}

// response
export interface ResponseRiwayatPengajuanReturnType {
  id: number;
  returnTransactionId: number;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "role">;
  status: RETURN_STATUS;
  createdAt: Date;
  updatedAt: Date;
  keterangan: string;
}

// response with meta type
export interface ResponseRiwayatPengajuanReturnWithMetaType {
  data: Array<ResponseRiwayatPengajuanReturnType>;
  meta: MetaType;
}

export interface ResponseRiwayatPengajuanReturnForHighlightType extends ResponseRiwayatPengajuanReturnType {
  pelangganId: number;
  transactionId: number;
}

export interface ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType {
  data: Array<ResponseRiwayatPengajuanReturnForHighlightType>;
  meta: MetaType;
}
