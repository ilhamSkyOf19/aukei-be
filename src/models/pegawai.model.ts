import { MetaType, ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

// create
export interface CreatePegawaiForRequestType extends Pick<
  IPenggunaInternalType,
  "nama" | "password" | "username"
> {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
  confirmPassword: string;
}

// update
export interface UpdatePegawaiForRequestType extends Partial<CreatePegawaiForRequestType> {}

export interface CreatePegawaiForServiceType extends Pick<
  IPenggunaInternalType,
  "nama" | "password" | "username"
> {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
}

// update
export interface UpdatePegawaiForServiceType extends Partial<CreatePegawaiForServiceType> {}

// response pegawai
export interface ResponsePegawaiType extends Pick<
  IPenggunaInternalType,
  "id" | "nama" | "username" | "isActive"
> {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
}

// to response
export const toResponsePegawaiType = (
  pegawai: ResponsePegawaiType,
): ResponsePegawaiType => pegawai;

// response pegawai
export interface ResponsePegawaiWithPaginationType {
  data: ResponsePegawaiType[];
  meta: MetaType;
}
