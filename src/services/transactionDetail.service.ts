// import prisma from "../libs/prisma";
// import {
//   ResponseTransactionDetailType,
//   toResponseTransactionDetail,
// } from "../models/transactionDetail.model";
// import { generateImgUrl } from "../utils/utils";

// export class TransactionDetailServices {
//   // find by id
//   static async findById(
//     id: number,
//   ): Promise<ResponseTransactionDetailType | null> {
//     // call db
//     const result = await prisma.transactionDetail.findUnique({
//       where: {
//         id,
//       },
//       select: {
//         id: true,
//         quantity: true,
//         hargaJual: true,
//         transactionId: true,
//         createdAt: true,
//         updatedAt: true,
//         subtotal: true,
//         totalHarga: true,
//         diskon: true,
//         produk: {
//           select: {
//             id: true,
//             img: true,
//           },
//         },
//         kodeProduk: true,
//         namaProduk: true,
//       },
//     });

//     if (!result) return null;

//     return toResponseTransactionDetail({
//       ...result,
//       hargaJual: Number(result.hargaJual),
//       diskon: Number(result.diskon),
//       subtotal: Number(result.subtotal),
//       totalHarga: Number(result.totalHarga),
//       produk: {
//         ...result.produk,
//         img: generateImgUrl({
//           filename: result.produk.img,
//           folderPath: "produk",
//         }),
//         kode: result.kodeProduk,
//         nama: result.namaProduk,
//       },
//     });
//   }

//   //   check existing data
//   static async checkExistingData(id: number): Promise<boolean> {
//     // call db
//     const result = await prisma.transactionDetail.findUnique({
//       where: {
//         id,
//       },
//     });

//     // check result
//     if (!result) return false;

//     return true;
//   }
// }
