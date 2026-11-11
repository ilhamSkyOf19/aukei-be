import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

export interface IPenggunaInternalType {
  id: number;
  nama: string;
  username: string;
  password: string;
  isActive: boolean;
  email?: string | null;
  role: ROLE_INTERNAL_TYPE;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestRegisterPenggunaInternalType = Omit<
  IPenggunaInternalType,
  "id" | "createdAt" | "updatedAt" | "role" | "isActive" | "email"
> & {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
  confirmPassword: string;
};

export type RequestLoginPenggunaInternalType = Pick<
  IPenggunaInternalType,
  "password"
> & {
  identifier: string;
};

export type ServiceCreatePenggunaInternalType = Omit<
  IPenggunaInternalType,
  "id" | "createdAt" | "updatedAt" | "role" | "isActive" | "email"
> & {
  role: ROLE_INTERNAL_TYPE;
};

export type PayloadPenggunaInternalType = Omit<
  IPenggunaInternalType,
  "password" | "createdAt" | "updatedAt"
>;

export type ResponsePenggunaInternalType = PayloadPenggunaInternalType;

export interface RequestUpdateDataPenggunaType {
  username: string;
  nama: string;
  email: string;
  password: string;
}
