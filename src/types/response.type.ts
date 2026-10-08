import { Response } from "express";

export interface ResponseStructure<T> {
  meta: {
    statusCode: number;
    message: string;
    customField?: string[];
  };
  data: T;
}

export class ResponseResult {
  static success<T>(
    data: T,
    res: Response<ResponseStructure<T>>,
    statusCode?: number,
    message?: string,
  ) {
    return res.status(statusCode || 200).json({
      meta: {
        statusCode: statusCode || 200,
        message: message || "success",
      },
      data: data,
    });
  }

  static successNoContent(
    res: Response<ResponseStructure<null>>,
    message?: string,
  ) {
    return res.status(204).json({
      meta: {
        statusCode: 204,
        message: message || "success",
      },
      data: null,
    });
  }
  static error(
    res: Response<ResponseStructure<null>>,
    statusCode?: number,
    message?: string,
    customField?: string[],
  ) {
    return res.status(statusCode || 500).json({
      meta: {
        statusCode: statusCode || 500,
        message: message || "error",
        customField: customField,
      },
      data: null,
    });
  }

  static notFound(res: Response<ResponseStructure<null>>, message?: string) {
    return res.status(404).json({
      meta: {
        statusCode: 404,
        message: message || "Resource not found",
      },
      data: null,
    });
  }

  static unauthorized(
    res: Response<ResponseStructure<null>>,
    message?: string,
  ) {
    return res.status(401).json({
      meta: {
        statusCode: 401,
        message: message || "Unauthorized",
      },
      data: null,
    });
  }

  static forbidden(res: Response<ResponseStructure<null>>, message?: string) {
    return res.status(403).json({
      meta: {
        statusCode: 403,
        message: message || "Forbidden",
      },
      data: null,
    });
  }
}

export class AppError extends Error {
  statusCode: number;
  customField?: string[];

  constructor(message: string, statusCode = 400, customField?: string[]) {
    super(message);

    this.name = "AppError";
    this.statusCode = statusCode;
    this.customField = customField;
  }
}
