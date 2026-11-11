import { Request, Response } from "express";
import { SchedulerService } from "../services/scheduler.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { NotifikasiTempoServices } from "../services/notifikasiTempo.service";
import { INSTALLMENT_STATUS_TYPE } from "../types/constant.types";

export class SchedulerControllers {
  static async updateTempoOverdue(
    _req: Request,
    res: Response<
      ResponseStructure<{
        updatedInstallment: number;
        updatedTempo: number;
        dataTempo: { tempoId: number; installmentId: number }[];
      } | null>
    >,
  ) {
    try {
      const result = await SchedulerService.updateTempoOverdue();

      await NotifikasiTempoServices.pushNotifikasiTempo(
        result.dataTempo.map((item) => ({
          installmentId: item.installmentId,
          tempoId: item.tempoId,
          status: INSTALLMENT_STATUS_TYPE.OVERDUE,
        })),
      );

      return ResponseResult.success(
        result,
        res,
        200,
        "Data tempo jatuh tempo berhasil diperbarui",
      );
    } catch (error) {
      console.error("Gagal memperbarui tempo jatuh tempo:", error);

      return ResponseResult.error(
        res,
        500,
        "Gagal memperbarui data tempo jatuh tempo",
      );
    }
  }
}
