import { PayloadPenggunaInternalType } from "./penggunaInternal.model";

export interface IActivationCode {
  id: number;
  pengguna: PayloadPenggunaInternalType;
  expiredAt: Date;
  resetToken: string;
  code: number;
}

export interface SendEmailType {
  email: string;
}

export interface ActivationRequestType extends Pick<IActivationCode, "code"> {}

export interface ResponseActivationType extends Omit<
  IActivationCode,
  "code" | "resetToken"
> {}

export const toResponseActivationType = (
  activation: ResponseActivationType,
): ResponseActivationType => activation;
