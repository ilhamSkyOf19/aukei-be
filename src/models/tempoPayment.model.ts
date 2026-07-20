export interface ITempoPaymentType {
  id: number;
  installmentId: number;
  nominal: number;
  tanggalBayar: Date;
  keterangan: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateTempoPaymentType extends Pick<
  ITempoPaymentType,
  "nominal" | "installmentId"
> {
  keterangan?: string;
}

// response
export interface ResponseTempoPaymentType extends ITempoPaymentType {}

export const toResponseTempoPaymentType = (
  payment: ResponseTempoPaymentType,
): ResponseTempoPaymentType => payment;
