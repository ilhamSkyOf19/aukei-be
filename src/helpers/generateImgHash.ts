import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const generateImgHash = async (filename: string): Promise<string> => {
  const filePath = path.join(
    process.cwd(),
    "public",
    "uploads",
    "produk",
    filename,
  );

  const buffer = await readFile(filePath);

  return createHash("sha256").update(buffer).digest("hex");
};
