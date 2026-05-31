import { Request } from "express";
import { existsSync, mkdirSync } from "fs";
import { access, unlink } from "fs/promises";
import multer, { FileFilterCallback, Multer } from "multer";
import path from "path";
import { ENV } from "../utils/env/env";

export class FileService {
  // upload
  static upload(params: {
    pathname: string;
    name: string;
    allowMimeTypes: string[];
  }): Multer {
    const { pathname, name, allowMimeTypes } = params;
    // create storage for multer
    const storage = multer.diskStorage({
      // destination
      destination: function (
        _req: Request,
        _file: Express.Multer.File,
        cb: (error: Error | null, destination: string) => void,
      ) {
        // initialize folder for upload
        // base folder
        const baseFolder = path.join(
          __dirname,
          "../../public/",
          ENV.PATH_TO_UPLOAD,
        );

        const upload: string = path.join(baseFolder, pathname);

        // check folder upload
        if (!existsSync(baseFolder)) {
          // create folder uploads
          mkdirSync(baseFolder, {
            recursive: true,
          });
        }
        // check existing folder
        if (!existsSync(upload)) {
          // create folder folder destination
          mkdirSync(upload, {
            recursive: true,
          });
        }

        // callback
        cb(null, upload);
      },

      //   filename
      filename: function (
        _req: Request,
        file: Express.Multer.File,
        cb: (error: Error | null, filename: string) => void,
      ) {
        // generate uniq for pathname
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);

        // ext
        const ext = path.extname(file.originalname).toLowerCase();

        // callback
        cb(null, name + "-" + uniqueSuffix + ext);
      },
    });
    //   file filter
    const fileFilter = (
      _req: Request,
      file: Express.Multer.File,
      cd: FileFilterCallback,
    ): void => {
      // cek
      if (allowMimeTypes.includes(file.mimetype)) {
        cd(null, true);
      } else {
        cd(new Error("Invalid file type"));
      }
    };

    // upload
    return multer({
      storage,
      fileFilter,
      limits: { fileSize: 2 * 1024 * 1024 }, // max 2MB
    });
  }

  //   delete file from request
  static async deleteFileFromRequest(
    filePaths: string | string[],
  ): Promise<void> {
    // cek file
    if (!filePaths) return;

    // convert array if filePaths no array
    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];

    // delete file
    await Promise.all(
      paths.map(async (filePath) => {
        try {
          // cek file exist
          await access(filePath);

          // delete file
          await unlink(filePath);

          // cek console
          console.log("file deleted");
        } catch (error) {
          // cek console
          console.log(error);
        }
      }),
    );
  }

  // delete file from path
  static async deleteFileFromPath(
    folder: string,
    files: string | string[],
  ): Promise<void> {
    // cek path
    if (!folder || !files) return;

    const arrayfiles = Array.isArray(files) ? files : [files];

    try {
      await Promise.all(
        arrayfiles.map(async (file) => {
          const fullPath = path.join(
            __dirname,
            "../../public",
            ENV.PATH_TO_UPLOAD,
            folder,
            file,
          );

          try {
            // cek file exist
            await access(fullPath);

            // delete file
            await unlink(fullPath);

            // cek console
            console.log("file deleted");
          } catch (error) {
            // cek console
            console.log(error);
          }
        }),
      );
    } catch (error) {
      // cek console
      console.log(error);
    }
  }
}
