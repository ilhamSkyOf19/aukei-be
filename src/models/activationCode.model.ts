import { PayloadPenggunaInternalType } from "./penggunaInternal.model";

export interface IActivationCode {
  id: number;
  pengguna: PayloadPenggunaInternalType;
  expiredAt: Date;
  resetToken: string;
  code: number;
}

export interface RequestSendEmailType {
  email: string;
}

export type RequestActivationCodeType = Pick<IActivationCode, "code">;

export type ResponseActivationCodeType = Omit<
  IActivationCode,
  "code" | "resetToken"
>;

export const toResponseActivationCodeType = (
  activation: ResponseActivationCodeType,
): ResponseActivationCodeType => activation;
