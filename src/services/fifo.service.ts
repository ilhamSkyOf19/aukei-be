import prisma from "../libs/prisma";
import { ResponseFifoDetailType } from "../models/fifo.model";

export class FifoServices {
  // find many by id transaction detail
  static async findManyByTransactionDetailId(params: {
    transactionDetailId: number;
  }): Promise<ResponseFifoDetailType[] | null> {
    const result = await prisma.transactionDetailFifo.findMany({
      where: {
        transactionDetailId: params.transactionDetailId,
      },
      select: {
        id: true,
        quantity: true,
        hargaBeli: true,
        subTotalHpp: true,
      },
    });

    if (!result) return null;

    return result.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      hargaBeli: Number(item.hargaBeli),
      subTotalHpp: Number(item.subTotalHpp),
    }));
  }
}
