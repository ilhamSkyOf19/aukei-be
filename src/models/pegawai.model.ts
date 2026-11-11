import { MetaType, ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export type RequestCreatePegawaiType = Pick<
  IPenggunaInternalType,
  "nama" | "password" | "username"
> & {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
  confirmPassword: string;
};

export type RequestUpdatePegawaiType = Partial<RequestCreatePegawaiType>;

export type ServiceCreatePegawaiType = Pick<
  IPenggunaInternalType,
  "nama" | "password" | "username"
> & {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
};

export type ServiceUpdatePegawaiType = Partial<ServiceCreatePegawaiType>;

export type ResponsePegawaiType = Pick<
  IPenggunaInternalType,
  "id" | "nama" | "username" | "isActive"
> & {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
};

export interface ResponsePegawaiWithPaginationType {
  data: ResponsePegawaiType[];
  meta: MetaType;
}
