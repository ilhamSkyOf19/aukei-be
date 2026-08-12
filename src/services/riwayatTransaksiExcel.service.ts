// services/excel/riwayatTransaksiPelanggan.service.ts

import ExcelJS from "exceljs";
import { ResponseRiwayatTransaksiPelangganType } from "../models/transaction.model";
import { formatTanggalPanjang } from "../helpers/helpers";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";

// ==================== KONFIGURASI DESAIN ====================
const COLORS = {
  primary: "FF1E3A5F",
  accent: "FF2563EB",
  textDark: "FF1F2937",
  textMuted: "FF6B7280",
  border: "FFE5E7EB",
  bgLight: "FFF3F4F6",
  bgCard: "FFF8FAFC",
  success: "FF16A34A",
  successBg: "FFDCFCE7",
  danger: "FFDC2626",
  dangerBg: "FFFEE2E2",
  warning: "FFD97706",
  warningBg: "FFFEF3C7",
  white: "FFFFFFFF",
};

const TABLE_START_ROW_OFFSET = 2;

// ==================== HELPER FORMAT ====================

function formatMetodePembayaran(metode: PAYMENT_METHOD_TYPE): string {
  const map: Record<string, string> = {
    TRANSFER: "Transfer",
    CASH: "Tunai",
    QRIS: "QRIS",
    TEMPO: "Tempo",
  };
  return map[metode] ?? metode;
}

function getStatusLabel(
  status: TRANSACTION_STATUS_TYPE,
  statusTempo?: TEMPO_STATUS_TYPE,
): { label: string; bg: string; color: string } {
  if (statusTempo) {
    switch (statusTempo) {
      case "PAID":
        return { label: "Lunas", bg: COLORS.successBg, color: COLORS.success };
      case "UNPAID":
        return {
          label: "Belum Lunas",
          bg: COLORS.warningBg,
          color: COLORS.warning,
        };
      case "PARTIAL":
        return {
          label: "Berjalan",
          bg: COLORS.warningBg,
          color: COLORS.warning,
        };
      default:
        return {
          label: statusTempo,
          bg: COLORS.bgLight,
          color: COLORS.textMuted,
        };
    }
  }
  switch (status) {
    case "COMPLETED":
      return { label: "Selesai", bg: COLORS.successBg, color: COLORS.success };
    case "CANCELLED":
      return { label: "Batal", bg: COLORS.dangerBg, color: COLORS.danger };
    default:
      return { label: status, bg: COLORS.bgLight, color: COLORS.textMuted };
  }
}

// ==================== LAYOUT (dihitung di awal, sebelum menulis apa pun) ====================
// Supaya formula statistik bisa mereferensi baris tabel yang posisinya
// belum ditulis saat statistik digambar (statistik ditulis duluan, tabel belakangan).

interface SheetLayout {
  headerTitleRow: number;
  headerSubRow: number;
  customerLabelRow: number;
  customerValueRow: number;
  hasStatistik: boolean;
  statistikTitleRow: number;
  statistikLabelRow: number;
  statistikValueRow: number;
  hasTransaksi: boolean;
  tableTitleRow: number;
  tableHeaderRow: number;
  tableDataStartRow: number;
  tableDataEndRow: number; // valid hanya jika hasTransaksi = true
}

function computeLayout(
  hasStatistik: boolean,
  transaksiCount: number,
): SheetLayout {
  const headerTitleRow = 1;
  const headerSubRow = 2;
  let cursor = headerSubRow + 2;

  const customerLabelRow = cursor;
  const customerValueRow = cursor + 1;
  cursor = customerValueRow + 2;

  let statistikTitleRow = 0;
  let statistikLabelRow = 0;
  let statistikValueRow = 0;

  if (hasStatistik) {
    statistikTitleRow = cursor;
    statistikLabelRow = cursor + 1;
    statistikValueRow = cursor + 2;
    cursor = statistikValueRow + 1;
  }

  cursor += TABLE_START_ROW_OFFSET;

  const tableTitleRow = cursor;
  const tableHeaderRow = cursor + 1;
  const tableDataStartRow = tableHeaderRow + 1;
  const hasTransaksi = transaksiCount > 0;
  const tableDataEndRow = hasTransaksi
    ? tableDataStartRow + transaksiCount - 1
    : tableDataStartRow;

  return {
    headerTitleRow,
    headerSubRow,
    customerLabelRow,
    customerValueRow,
    hasStatistik,
    statistikTitleRow,
    statistikLabelRow,
    statistikValueRow,
    hasTransaksi,
    tableTitleRow,
    tableHeaderRow,
    tableDataStartRow,
    tableDataEndRow,
  };
}

// ==================== MAIN SERVICE ====================

export async function generateRiwayatTransaksiPelangganExcel(
  payload: ResponseRiwayatTransaksiPelangganType,
): Promise<ExcelJS.Buffer> {
  const { pelanggan, statistik, transaksi } = payload.data;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sistem Kasir";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Riwayat Transaksi", {
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true },
  });

  sheet.columns = [
    { key: "no", width: 6 },
    { key: "nomor", width: 24 },
    { key: "tanggal", width: 22 },
    { key: "metode", width: 16 },
    { key: "item", width: 10 },
    { key: "bayar", width: 20 },
    { key: "status", width: 18 },
  ];

  const layout = computeLayout(!!statistik, transaksi?.length ?? 0);

  drawHeader(sheet, layout);
  drawCustomerInfo(sheet, layout, pelanggan);

  if (statistik) {
    drawStatistik(sheet, layout, statistik);
  }

  if (transaksi && transaksi.length > 0) {
    drawTransaksiTable(sheet, layout, transaksi);
  } else {
    const row = layout.tableTitleRow;
    sheet.mergeCells(row, 1, row, 7);
    const emptyCell = sheet.getCell(row, 1);
    emptyCell.value = "Belum ada data transaksi untuk pelanggan ini.";
    emptyCell.font = { italic: true, color: { argb: COLORS.textMuted } };
    emptyCell.alignment = { horizontal: "center", vertical: "middle" };
  }

  return workbook.xlsx.writeBuffer();
}

// ==================== SECTION: HEADER ====================

function drawHeader(sheet: ExcelJS.Worksheet, layout: SheetLayout) {
  const { headerTitleRow, headerSubRow } = layout;

  sheet.mergeCells(headerTitleRow, 1, headerTitleRow, 7);
  const titleCell = sheet.getCell(headerTitleRow, 1);
  titleCell.value = "Riwayat Transaksi Pelanggan";
  titleCell.font = { size: 16, bold: true, color: { argb: COLORS.white } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(headerTitleRow).height = 28;
  fillRowBackground(sheet, headerTitleRow, 1, 7, COLORS.primary);

  sheet.mergeCells(headerSubRow, 1, headerSubRow, 7);
  const subtitleCell = sheet.getCell(headerSubRow, 1);
  subtitleCell.value = `Dicetak pada ${new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
  subtitleCell.font = { size: 9, italic: true, color: { argb: COLORS.white } };
  subtitleCell.alignment = {
    vertical: "middle",
    horizontal: "left",
    indent: 1,
  };
  sheet.getRow(headerSubRow).height = 18;
  fillRowBackground(sheet, headerSubRow, 1, 7, COLORS.primary);
}

// ==================== SECTION: CUSTOMER INFO ====================

function drawCustomerInfo(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  pelanggan: ResponseRiwayatTransaksiPelangganType["data"]["pelanggan"],
) {
  const { customerLabelRow: labelRow, customerValueRow: valueRow } = layout;

  setLabelCell(sheet, labelRow, 1, "NAMA PELANGGAN");
  setLabelCell(sheet, labelRow, 3, "NO. WHATSAPP");
  setLabelCell(sheet, labelRow, 5, "STATUS");

  sheet.mergeCells(valueRow, 1, valueRow, 2);
  const namaCell = sheet.getCell(valueRow, 1);
  namaCell.value = pelanggan.nama;
  namaCell.font = { size: 12, bold: true, color: { argb: COLORS.textDark } };

  sheet.mergeCells(valueRow, 3, valueRow, 4);
  const waCell = sheet.getCell(valueRow, 3);
  waCell.value = pelanggan.noWa;
  waCell.font = { size: 12, bold: true, color: { argb: COLORS.textDark } };

  const statusCell = sheet.getCell(valueRow, 5);
  statusCell.value = pelanggan.isActive ? "Aktif" : "Tidak Aktif";
  statusCell.font = {
    size: 10,
    bold: true,
    color: { argb: pelanggan.isActive ? COLORS.success : COLORS.danger },
  };
  statusCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: pelanggan.isActive ? COLORS.successBg : COLORS.dangerBg },
  };
  statusCell.alignment = { horizontal: "center", vertical: "middle" };

  applyBoxBorder(sheet, labelRow, 1, valueRow, 7, COLORS.border);
  fillRowBackground(sheet, labelRow, 1, 7, COLORS.bgCard);
  fillRowBackground(sheet, valueRow, 1, 7, COLORS.bgCard);
}

function setLabelCell(
  sheet: ExcelJS.Worksheet,
  row: number,
  col: number,
  text: string,
) {
  const cell = sheet.getCell(row, col);
  cell.value = text;
  cell.font = { size: 8, color: { argb: COLORS.textMuted } };
}

// ==================== SECTION: STATISTIK (PAKAI RUMUS) ====================

function drawStatistik(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  statistik: NonNullable<
    ResponseRiwayatTransaksiPelangganType["data"]["statistik"]
  >,
) {
  const {
    statistikTitleRow: titleRow,
    statistikLabelRow: labelRow,
    statistikValueRow: valueRow,
  } = layout;

  const titleCell = sheet.getCell(titleRow, 1);
  titleCell.value = "Ringkasan Statistik";
  titleCell.font = { size: 11, bold: true, color: { argb: COLORS.textDark } };

  // Kolom "Total Bayar" tabel = F, kolom "Item" tabel = E, kolom "Nomor Transaksi" = B
  const bayarRange = `F${layout.tableDataStartRow}:F${layout.tableDataEndRow}`;
  const itemRange = `E${layout.tableDataStartRow}:E${layout.tableDataEndRow}`;
  const nomorRange = `B${layout.tableDataStartRow}:B${layout.tableDataEndRow}`;

  // Kalau tidak ada data transaksi, formula dihindari (biar tidak #DIV/0!) -> pakai 0
  const hasData = layout.hasTransaksi;

  const items: {
    label: string;
    value: string | number | { formula: string };
    format?: string;
  }[] = [
    {
      label: "Total Transaksi",
      value: hasData ? { formula: `COUNTA(${nomorRange})` } : 0,
      format: '0"x"',
    },
    {
      label: "Total Omzet",
      value: hasData ? { formula: `SUM(${bayarRange})` } : 0,
      format: '"Rp" #,##0',
    },
    {
      label: "Rata-rata / Transaksi",
      value: hasData ? { formula: `IFERROR(AVERAGE(${bayarRange}),0)` } : 0,
      format: '"Rp" #,##0',
    },
    // Total produk (jumlah jenis produk berbeda) tidak bisa diturunkan dari
    // tabel transaksi ini (tabel tidak punya rincian per-produk), jadi tetap nilai statis dari backend
    {
      label: "Produk Terjual",
      value: `${statistik.totalProdukTerjual} produk`,
    },
    {
      label: "Item Terjual",
      value: hasData ? { formula: `SUM(${itemRange})` } : 0,
      format: '0" item"',
    },
  ];

  items.forEach((item, i) => {
    const col = i + 1;

    const labelCell = sheet.getCell(labelRow, col);
    labelCell.value = item.label.toUpperCase();
    labelCell.font = { size: 7, color: { argb: COLORS.textMuted } };

    const valueCell = sheet.getCell(valueRow, col);
    if (typeof item.value === "object" && "formula" in item.value) {
      valueCell.value = { formula: item.value.formula };
    } else {
      valueCell.value = item.value;
    }
    if (item.format) valueCell.numFmt = item.format;
    valueCell.font = { size: 10, bold: true, color: { argb: COLORS.primary } };

    fillRowBackground(sheet, labelRow, col, col, COLORS.bgLight);
    fillRowBackground(sheet, valueRow, col, col, COLORS.bgLight);

    labelCell.border = {
      left: { style: "medium", color: { argb: COLORS.accent } },
    };
    valueCell.border = {
      left: { style: "medium", color: { argb: COLORS.accent } },
    };
  });

  sheet.getRow(labelRow).height = 14;
  sheet.getRow(valueRow).height = 18;
}

// ==================== SECTION: TABEL TRANSAKSI ====================

function drawTransaksiTable(
  sheet: ExcelJS.Worksheet,
  layout: SheetLayout,
  transaksi: NonNullable<
    ResponseRiwayatTransaksiPelangganType["data"]["transaksi"]
  >,
) {
  const {
    tableTitleRow: titleRow,
    tableHeaderRow: headerRow,
    tableDataStartRow: dataStartRow,
  } = layout;

  const titleCell = sheet.getCell(titleRow, 1);
  titleCell.value = "Detail Transaksi";
  titleCell.font = { size: 11, bold: true, color: { argb: COLORS.textDark } };

  const headers = [
    "No",
    "Nomor Transaksi",
    "Tanggal",
    "Metode",
    "Item",
    "Total Bayar",
    "Status",
  ];
  headers.forEach((label, i) => {
    const cell = sheet.getCell(headerRow, i + 1);
    cell.value = label;
    cell.font = { size: 9, bold: true, color: { argb: COLORS.white } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.primary },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: i === 0 ? "center" : "left",
    };
  });
  sheet.getRow(headerRow).height = 20;

  sheet.views = [{ state: "frozen", ySplit: headerRow }];

  transaksi.forEach((trx, index) => {
    const row = dataStartRow + index;
    const isEven = index % 2 === 0;
    const bgColor = isEven ? COLORS.bgCard : COLORS.white;

    const noCell = sheet.getCell(row, 1);
    noCell.value = index + 1;
    noCell.alignment = { horizontal: "center" };

    sheet.getCell(row, 2).value = trx.nomorTransaksi ?? "-";
    sheet.getCell(row, 2).font = {
      bold: true,
      size: 9,
      color: { argb: COLORS.textDark },
    };

    sheet.getCell(row, 3).value = trx.completedAt
      ? formatTanggalPanjang(trx.completedAt)
      : "-";
    sheet.getCell(row, 3).font = { size: 9, color: { argb: COLORS.textMuted } };

    sheet.getCell(row, 4).value = trx.metodePembayaran
      ? formatMetodePembayaran(trx.metodePembayaran)
      : "-";

    const itemCell = sheet.getCell(row, 5);
    itemCell.value = trx.totalItem;
    itemCell.alignment = { horizontal: "center" };

    const bayarCell = sheet.getCell(row, 6);
    bayarCell.value = trx.totalBayar;
    bayarCell.numFmt = '"Rp" #,##0';
    bayarCell.font = { bold: true, size: 9, color: { argb: COLORS.primary } };

    const statusInfo = getStatusLabel(trx.status, trx.statusTempo);
    const statusCell = sheet.getCell(row, 7);
    statusCell.value = statusInfo.label;
    statusCell.font = {
      bold: true,
      size: 9,
      color: { argb: statusInfo.color },
    };
    statusCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: statusInfo.bg },
    };
    statusCell.alignment = { horizontal: "center", vertical: "middle" };

    for (let col = 1; col <= 6; col++) {
      const cell = sheet.getCell(row, col);
      if (!cell.fill) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: bgColor },
        };
      }
      cell.border = {
        bottom: { style: "thin", color: { argb: COLORS.border } },
      };
    }
    statusCell.border = {
      bottom: { style: "thin", color: { argb: COLORS.border } },
    };

    sheet.getRow(row).height = 18;
  });

  const lastDataRow = layout.tableDataEndRow;

  sheet.autoFilter = {
    from: { row: headerRow, column: 1 },
    to: { row: headerRow, column: 7 },
  };

  applyBoxBorder(sheet, headerRow, 1, lastDataRow, 7, COLORS.border);
}

// ==================== HELPER STYLING ====================

function fillRowBackground(
  sheet: ExcelJS.Worksheet,
  row: number,
  colStart: number,
  colEnd: number,
  color: string,
) {
  for (let col = colStart; col <= colEnd; col++) {
    sheet.getCell(row, col).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: color },
    };
  }
}

function applyBoxBorder(
  sheet: ExcelJS.Worksheet,
  rowStart: number,
  colStart: number,
  rowEnd: number,
  colEnd: number,
  color: string,
) {
  for (let row = rowStart; row <= rowEnd; row++) {
    for (let col = colStart; col <= colEnd; col++) {
      const cell = sheet.getCell(row, col);
      const border: Partial<ExcelJS.Borders> = { ...cell.border };
      if (row === rowStart)
        border.top = { style: "thin", color: { argb: color } };
      if (row === rowEnd)
        border.bottom = { style: "thin", color: { argb: color } };
      if (col === colStart)
        border.left = { style: "thin", color: { argb: color } };
      if (col === colEnd)
        border.right = { style: "thin", color: { argb: color } };
      cell.border = border;
    }
  }
}
