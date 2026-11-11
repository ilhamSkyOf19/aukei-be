import { MetaType, RETURN_STATUS } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface IRiwayatPengajuanReturnType {
  id: number;
  returnTransactionId: number;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "role">;
  status: RETURN_STATUS;
  createdAt: Date;
  updatedAt: Date;
  keterangan: string;
}

export interface ServiceCreateRiwayatPengajuanReturnType {
  keterangan: string;
  authorId: number;
  returnTransactionId: number;
  status: RETURN_STATUS;
}

export type ResponseRiwayatPengajuanReturnType = IRiwayatPengajuanReturnType;

export interface ResponseRiwayatPengajuanReturnWithMetaType {
  data: ResponseRiwayatPengajuanReturnType[];
  meta: MetaType;
}

export interface ResponseRiwayatPengajuanReturnForHighlightType extends ResponseRiwayatPengajuanReturnType {
  pelangganId: number;
  transactionId: number;
}

export interface ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType {
  data: ResponseRiwayatPengajuanReturnForHighlightType[];
  meta: MetaType;
}
