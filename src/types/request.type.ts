import { Request } from "express";
import { ROLE_INTERNAL_TYPE } from "./constant.types";

export interface AuthRequest<
  params = {},
  _ = {},
  body = {},
  query = {},
> extends Request<params, _, body, query> {
  data?: {
    id: number;
    nama: string;
    username: string;
    email?: string | null;
    role: ROLE_INTERNAL_TYPE;
  };
}
