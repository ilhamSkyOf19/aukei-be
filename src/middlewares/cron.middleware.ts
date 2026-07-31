import { NextFunction, Request, Response } from "express";
import { ENV } from "../utils/env/env";

export const verifyCronSecretMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const secret = req.header("X-Cron-Secret");

  const userAgent = req.header("User-Agent");

  if (userAgent !== "AUKEI-SCHEDULER") {
    return res.sendStatus(401);
  }

  if (!secret) {
    return res.status(401).json({
      success: false,
      message: "Cron secret is required.",
    });
  }

  if (secret !== ENV.SECRET_KEY_CRON) {
    return res.status(401).json({
      success: false,
      message: "Invalid cron secret.",
    });
  }

  next();
};
