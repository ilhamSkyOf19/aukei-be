import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import { ENV } from "./env/env";
import { Response } from "express";

export const ACCESS_TOKEN_TTL = "12h";
export const ACCESS_TOKEN_MAX_AGE = 12 * 60 * 60 * 1000;

export const REFRESH_TOKEN_DAYS = 7;
export const REFRESH_TOKEN_MAX_AGE = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

export const generateAccessToken = (payload: object) => {
  return jwt.sign(payload, ENV.SECRET_KEY, {
    expiresIn: ACCESS_TOKEN_TTL,
  });
};

export const generateRefreshToken = () => {
  return randomBytes(64).toString("hex");
};

export const hashRefreshToken = (token: string) => {
  return createHash("sha256").update(token).digest("hex");
};

export const accessCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api",
  maxAge: ACCESS_TOKEN_MAX_AGE,
};

export const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api/auth",
  maxAge: REFRESH_TOKEN_MAX_AGE,
};

export const clearAuthCookies = (res: Response) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api",
  });

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth",
  });
};
