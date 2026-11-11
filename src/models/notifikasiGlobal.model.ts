import { ResponseNotifikasiPengajuanBarangType } from "./notifikasiPengajuanBarang.model";
import { INotifikasiProdukType } from "./notifikasiProduk.model";
import { INotifikasiTempo } from "./notifikasiTempo.model";
import { ResponseRiwayatPengajuanReturnForHighlightType } from "./riwayatPengajuanReturn.model";
import { ResponseRiwayatStockOpnameForNotifikasiType } from "./riwayatStockOpname.model";

export interface INotifikasiGlobalType {
  notifikasiProduk: INotifikasiProdukType[];
  notifikasiTempoOverdue: INotifikasiTempo[];
  notifikasiPengajuanBarang: ResponseNotifikasiPengajuanBarangType[];
  notifikasiPengajuanReturBarang: ResponseRiwayatPengajuanReturnForHighlightType[];
  notifikasiPengajuanStockOpname: ResponseRiwayatStockOpnameForNotifikasiType[];
}

export type ResponseNotifikasiGlobalType = INotifikasiGlobalType;
