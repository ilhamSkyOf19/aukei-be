import { NextFunction, Request, Response } from "express";
import {
  AppError,
  ResponseResult,
  ResponseStructure,
} from "../types/response.type";
import { ZodError } from "zod";
import { Prisma } from "../../generated/prisma/client";
import multer from "multer";

export const errorMiddleware = (
  err: any,
  req: Request,
  res: Response<ResponseStructure<null>>,
  _next: NextFunction,
) => {
  // ============================================================
  // GLOBAL ERROR LOG
  // ============================================================

  console.error("========================================");
  console.error("ERROR MIDDLEWARE");
  console.error("========================================");

  console.error("Time:", new Date().toISOString());
  console.error("Method:", req.method);
  console.error("URL:", req.originalUrl);

  // ============================================================
  // PRISMA ERROR
  // ============================================================

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const modelName = err.meta?.modelName as string | undefined;

    const message = err.message;

    const match = message.match(/constraint:\s*`([^`]+)`/);

    const constraintName = match?.[1] ?? null;

    console.error("========== PRISMA ERROR ==========");

    console.error("Prisma Code:", err.code);
    console.error("Model:", modelName);
    console.error("Constraint:", constraintName);
    console.error("Message:", err.message);
    console.error("Meta:", err.meta);
    console.error("Stack:", err.stack);

    console.error("==================================");

    switch (err.code) {
      case "P2002":
        return ResponseResult.error(res, 409, "unique constraint failed", [
          constraintName || modelName || "unknown",
        ]);

      case "P2025":
        return ResponseResult.error(res, 404, "Record not found", [
          modelName || "unknown",
        ]);

      case "P2003":
        return ResponseResult.error(
          res,
          400,
          "Relationship constraint failed",
          [constraintName || modelName || "unknown"],
        );

      default:
        return ResponseResult.error(res, 500, "Internal server error", [
          "prisma",
        ]);
    }
  }

  // ============================================================
  // PRISMA VALIDATION ERROR
  // ============================================================

  if (err instanceof Prisma.PrismaClientValidationError) {
    console.error("====== PRISMA VALIDATION ERROR ======");

    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    console.error("=====================================");

    return ResponseResult.error(res, 500, "Internal server error", [
      "prisma_validation",
    ]);
  }

  // ============================================================
  // PRISMA INITIALIZATION ERROR
  // ============================================================

  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error("=== PRISMA INITIALIZATION ERROR ===");

    console.error("Message:", err.message);
    console.error("Error Code:", err.errorCode);
    console.error("Stack:", err.stack);

    console.error("===================================");

    return ResponseResult.error(res, 500, "Internal server error", [
      "prisma_initialization",
    ]);
  }

  // ============================================================
  // PRISMA UNKNOWN ERROR
  // ============================================================

  if (err instanceof Prisma.PrismaClientUnknownRequestError) {
    console.error("===== PRISMA UNKNOWN ERROR =====");

    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    console.error("================================");

    return ResponseResult.error(res, 500, "Internal server error", [
      "prisma_unknown",
    ]);
  }

  // ============================================================
  // ZOD ERROR
  // ============================================================

  if (err instanceof ZodError) {
    console.error("========== ZOD ERROR ==========");

    console.error("Issues:", err.issues);
    console.error("Stack:", err.stack);

    console.error("================================");

    return ResponseResult.error(
      res,
      400,
      err.issues[0]?.message || "Invalid input",
    );
  }

  // ============================================================
  // MULTER ERROR
  // ============================================================

  if (err instanceof multer.MulterError) {
    console.error("========= MULTER ERROR =========");

    console.error("Code:", err.code);
    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    console.error("================================");

    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        return ResponseResult.error(res, 400, "file terlalu besar");

      case "LIMIT_FILE_COUNT":
        return ResponseResult.error(res, 400, "file terlalu banyak");

      case "MISSING_FIELD_NAME":
        return ResponseResult.error(res, 400, "file tidak ada");

      case "LIMIT_UNEXPECTED_FILE":
        return ResponseResult.error(res, 400, "file tidak sesuai");

      default:
        return ResponseResult.error(res, 500, "Internal server error", [
          "multer",
        ]);
    }
  }

  // ============================================================
  // CUSTOM FILE TYPE ERROR
  // ============================================================

  if (err instanceof Error && err.message === "Invalid file type") {
    console.error("======= INVALID FILE TYPE =======");

    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    console.error("=================================");

    return ResponseResult.error(
      res,
      400,
      "Tipe file tidak sesuai, hanya PDF yang diizinkan",
    );
  }

  // ============================================================
  // APP ERROR
  // ============================================================

  if (err instanceof AppError) {
    console.error("========== APP ERROR ==========");

    console.error("Status:", err.statusCode);
    console.error("Message:", err.message);
    console.error("Custom Field:", err.customField);
    console.error("Stack:", err.stack);

    console.error("================================");

    return ResponseResult.error(
      res,
      err.statusCode,
      err.message,
      err.customField,
    );
  }

  // ============================================================
  // NORMAL ERROR
  // ============================================================

  if (err instanceof Error) {
    console.error("========= GENERAL ERROR =========");

    console.error("Name:", err.name);
    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    console.error("=================================");

    return ResponseResult.error(res, 400, err.message);
  }

  // ============================================================
  // UNKNOWN ERROR
  // ============================================================

  console.error("========= UNKNOWN ERROR =========");

  console.error("Error:", err);

  console.error("=================================");

  return ResponseResult.error(
    res,
    err?.statusCode || 500,
    err?.message || "Internal server error",
  );
};
