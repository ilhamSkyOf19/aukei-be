// utils/tempoStatistic.ts

export type TempoInstallmentStatisticItem = {
  status: string;
  nominal: number;
  jatuhTempo: Date;
};

export type TempoStatisticResult = {
  tagihanBelumLunas: number;
  tagihanLunas: number;
  jatuhTempoTerdekat?: Date;
};

export const hitungStatistikTempo = (
  installments: TempoInstallmentStatisticItem[],
): TempoStatisticResult => {
  let tagihanBelumLunas = 0;
  let tagihanLunas = 0;
  let jatuhTempoTerdekat: Date | undefined;

  for (const installment of installments) {
    const nominal = installment.nominal;

    if (installment.status === "PAID") {
      tagihanLunas += nominal;
    } else if (
      installment.status === "UNPAID" ||
      installment.status === "OVERDUE"
    ) {
      tagihanBelumLunas += nominal;
    }

    if (
      installment.status !== "PAID" &&
      (!jatuhTempoTerdekat || installment.jatuhTempo < jatuhTempoTerdekat)
    ) {
      jatuhTempoTerdekat = installment.jatuhTempo;
    }
  }

  return {
    tagihanBelumLunas,
    tagihanLunas,
    jatuhTempoTerdekat,
  };
};
