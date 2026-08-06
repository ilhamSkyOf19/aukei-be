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
  returnTransactionId?: number | null;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "role">;
  status: RETURN_STATUS;
  createdAt: Date;
  updatedAt: Date;
}

// response with meta type
export interface ResponseRiwayatPengajuanReturnWithMetaType {
  data: Array<
    ResponseRiwayatPengajuanReturnType & {
      keterangan: string;
    }
  >;
  meta: MetaType;
}
