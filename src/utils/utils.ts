import { ENV } from "./env/env";

export const generateImgUrl = (params: {
  filename: string;
  folderPath: string;
}): string => {
  return `${ENV.BASE_URL}/uploads/${params.folderPath}/${params.filename}`;
};
