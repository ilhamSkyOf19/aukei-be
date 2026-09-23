export type CreateShadowTransactionType = {
  shadowFeatureId: number;
  startDate: Date;
  endDate: Date;
};

export type ShadowTransactionDetailResponseType = {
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
};

export type ShadowTransactionPaymentResponseType = {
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
};

export type ShadowTransactionResponseType = {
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

  details: ShadowTransactionDetailResponseType[];

  payments: ShadowTransactionPaymentResponseType[];
};

export type ResponseCreateShadowTransactionType = {
  shadowFeatureId: number;

  startDate: Date;
  endDate: Date;

  totalTransaction: number;
  totalCreated: number;
  totalSkipped: number;

  transactions: ShadowTransactionResponseType[];
};
