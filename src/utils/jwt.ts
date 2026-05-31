import jwt from "jsonwebtoken";
import { ENV } from "./env/env";
import { PayloadPenggunaInternalType } from "../models/penggunaInternal.model";

// access token
export const generateAccessToken = (payload: PayloadPenggunaInternalType) => {
  return jwt.sign(payload, ENV.SECRET_KEY, { expiresIn: "1d" });
};

// verify token
export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, ENV.SECRET_KEY);
};
