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

export interface RegisterPenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "id" | "createdAt" | "updatedAt" | "role" | "isActive" | "email"
> {
  role: Exclude<ROLE_INTERNAL_TYPE, "OWNER">;
  confirmPassword: string;
}

export interface LoginPenggunaInternalType extends Pick<
  IPenggunaInternalType,
  "password"
> {
  identifier: string;
}

export interface CreatePenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "id" | "createdAt" | "updatedAt" | "role" | "isActive" | "email"
> {
  role: ROLE_INTERNAL_TYPE;
}

export interface PayloadPenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "password" | "createdAt" | "updatedAt"
> {}

export interface ResponsePenggunaInternalType extends Omit<
  IPenggunaInternalType,
  "password" | "createdAt" | "updatedAt"
> {}

export const toResponsePenggunaInternal = (
  pengguna: ResponsePenggunaInternalType,
): ResponsePenggunaInternalType => {
  return {
    id: pengguna.id,
    nama: pengguna.nama,
    username: pengguna.username,
    isActive: pengguna.isActive,
    email: pengguna.email,
    role: pengguna.role,
  };
};

export interface UpdateDataPenggunaType {
  username: string;
  nama: string;
  email: string;
  password: string;
}
