import { startOfDay } from "date-fns";
import prisma from "../libs/prisma";
import {
  INSTALLMENT_STATUS_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";

export class SchedulerService {
  static async updateTempoOverdue(): Promise<{
    updatedInstallment: number;
    updatedTempo: number;
    dataTempo: {
      tempoId: number;
      installmentId: number;
    }[];
  }> {
    const today = startOfDay(new Date());

    return await prisma.$transaction(async (tx) => {
      // Ambil seluruh installment yang sudah jatuh tempo
      const overdueInstallments = await tx.tempoInstallment.findMany({
        where: {
          status: INSTALLMENT_STATUS_TYPE.UNPAID,
          jatuhTempo: {
            lt: today,
          },
        },
        select: {
          id: true,
          tempoId: true,
        },
      });

      if (overdueInstallments.length === 0) {
        return {
          updatedInstallment: 0,
          updatedTempo: 0,
          dataTempo: [],
        };
      }

      const installmentIds = overdueInstallments.map((item) => item.id);

      const tempoIds = [
        ...new Set(overdueInstallments.map((item) => item.tempoId)),
      ];

      // Update seluruh installment menjadi OVERDUE
      const installmentResult = await tx.tempoInstallment.updateMany({
        where: {
          id: {
            in: installmentIds,
          },
        },
        data: {
          status: INSTALLMENT_STATUS_TYPE.OVERDUE,
        },
      });

      // Update Tempo menjadi OVERDUE jika masih UNPAID
      const tempoResult = await tx.tempo.updateMany({
        where: {
          id: {
            in: tempoIds,
          },
          status: TEMPO_STATUS_TYPE.UNPAID,
        },
        data: {
          status: TEMPO_STATUS_TYPE.OVERDUE,
        },
      });

      return {
        updatedInstallment: installmentResult.count,
        updatedTempo: tempoResult.count,
        dataTempo: overdueInstallments.map((item) => ({
          tempoId: item.tempoId,
          installmentId: item.id,
        })),
      };
    });
  }
}
