export interface RequestCreateShadowTransactionType {
  shadowFeatureId: number;
  startDate: Date;
  endDate: Date;
}

export interface RequestCreateShadowCutTransactionType {
  shadowFeatureId: number;
  periode: number;
  customOmzet: number;
}

export interface IShadowTransactionDetailType {
  id: number;
  transactionDetailId: number;
  produkId: number;
  quantity: number;
  originalHargaJual: number;
  originalTotalHarga: number;
  originalDiskon: number;
  originalSubtotal: number;
  shadowHargaJual: number;
  shadowTotalHarga: number;
  shadowDiskon: number;
  shadowSubtotal: number;
  hpp: number | null;
  shadowLaba: number | null;
}

export type ResponseShadowTransactionDetailType = IShadowTransactionDetailType;

export interface IShadowTempoType {
  id: number;
  tempoId: number;
  originalTotalTagihan: number;
  originalUangMuka: number;
  shadowTotalTagihan: number;
  shadowUangMuka: number;
  periode: number;
  jumlahCicilan: number;
  status: string;
  installments: IShadowTempoInstallmentType[];
}

export type ResponseShadowTempoType = IShadowTempoType;

export interface IShadowTransactionPaymentType {
  id: number;
  transactionPaymentId: number;
  jenis: string;
  metodePembayaran: string;
  originalDibayar: number;
  originalKembalian: number;
  originalNominal: number;
  shadowDibayar: number;
  shadowKembalian: number;
  shadowNominal: number;
}

export type ResponseShadowTransactionPaymentType =
  IShadowTransactionPaymentType;

export interface IShadowTempoInstallmentType {
  id: number;
  tempoInstallmentId: number;
  cicilanKe: number;
  jatuhTempo: Date;
  originalNominal: number;
  shadowNominal: number;
  status: string;
  tanggalLunas: Date | null;
  payments: IShadowTempoPaymentType[];
}

export type ResponseShadowTempoInstallmentType = IShadowTempoInstallmentType;

export interface IShadowTempoPaymentType {
  id: number;
  tempoPaymentId: number;
  originalNominal: number;
  shadowNominal: number;
  metodePembayaran: string;
  tanggalBayar: Date;
  keterangan: string | null;
}

export type ResponseShadowTempoPaymentType = IShadowTempoPaymentType;

export interface IShadowTransactionType {
  id: number;
  transactionId: number;
  shadowFeatureId: number;
  originalTotalDiskon: number;
  originalTotalBayar: number;
  originalTotalDiBayar: number;
  shadowTotalDiskon: number;
  shadowTotalBayar: number;
  shadowTotalDiBayar: number;
  ongkir: number;
  details: IShadowTransactionDetailType[];
  payments: IShadowTransactionPaymentType[];
  tempo: IShadowTempoType | null;
}

export type ResponseShadowTransactionType = IShadowTransactionType;

export interface ResponseCreateShadowTransactionType {
  shadowFeatureId: number;
  startDate: Date;
  endDate: Date;
  totalTransaction: number;
  totalCreated: number;
  totalSkipped: number;
  transactions: ResponseShadowTransactionType[];
}

export interface ICandidateTransactionType {
  id: number;
  completedAt: Date | null;
  omzet: number;
}

export type SelectedTransaction = ICandidateTransactionType;

export interface IShadowTransactionSelectionType {
  id: number;
  shadowFeatureId: number;
  transactionId: number;
  createdAt: Date;
}

export type ResponseShadowTransactionSelectionType =
  IShadowTransactionSelectionType;

export interface ResponseCustomShadowTransactionType {
  shadowFeatureId: number;
  periode: number;
  targetOmzet: number;
  actualOmzet: number;
  selisihOmzet: number;
  actualModal: number;
  actualLaba: number;
  totalTransaction: number;
  totalAvailable: number;
  totalSelected: number;
  totalSkipped: number;
  transactions: ResponseShadowTransactionSelectionType[];
}
