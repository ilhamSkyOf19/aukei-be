import { MetaType, ROLE_INTERNAL_TYPE } from "../types/constant.types";

// Pengguna
export interface IPenggunaInternalType {
  id: number;
  nama: string;
  username: string;
  password: string;
  role: ROLE_INTERNAL_TYPE;
  createdAt: Date;
  updatedAt: Date;
}

// register for request
export interface RegisterPenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "id" | "createdAt" | "updatedAt" | "role"
> {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
  confirmPassword: string;
}

// login for request
export interface LoginPenggunaInternalType extends Pick<
  IPenggunaInternalType,
  "password"
> {
  identifier: string;
}

// create pengguna
export interface CreatePenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "id" | "createdAt" | "updatedAt" | "role"
> {
  role: ROLE_INTERNAL_TYPE;
}

// payload pengguna
export interface PayloadPenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "password" | "createdAt" | "updatedAt"
> {}

// response pengguna
export interface ResponsePenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "password" | "createdAt" | "updatedAt"
> {}

// to response payload
export const toResponsePenggunaInternal = (
  pengguna: ResponsePenggunaInternalType,
): ResponsePenggunaInternalType => {
  return {
    id: pengguna.id,
    nama: pengguna.nama,
    username: pengguna.username,
    role: pengguna.role,
  };
};
