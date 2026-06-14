import { INSTALLMENT_STATUS_TYPE } from "../types/constant.types";

export interface ITempoInstallmentType {
  id: number;
  tempoId: number;
  cicilanKe: number;
  jatuhTempo: Date;
  nominal: number;
  statsus: INSTALLMENT_STATUS_TYPE;
  tanggalLunas: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
