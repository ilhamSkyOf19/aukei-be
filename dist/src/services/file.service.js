"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileService = void 0;
const fs_1 = require("fs");
const promises_1 = require("fs/promises");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const env_1 = require("../utils/env/env");
class FileService {
    // upload
    static upload(params) {
        const { pathname, name, allowMimeTypes } = params;
        // create storage for multer
        const storage = multer_1.default.diskStorage({
            // destination
            destination: function (_req, _file, cb) {
                // initialize folder for upload
                // base folder
                const baseFolder = path_1.default.join(__dirname, "../../public/", env_1.ENV.PATH_TO_UPLOAD);
                const upload = path_1.default.join(baseFolder, pathname);
                // check folder upload
                if (!(0, fs_1.existsSync)(baseFolder)) {
                    // create folder uploads
                    (0, fs_1.mkdirSync)(baseFolder, {
                        recursive: true,
                    });
                }
                // check existing folder
                if (!(0, fs_1.existsSync)(upload)) {
                    // create folder folder destination
                    (0, fs_1.mkdirSync)(upload, {
                        recursive: true,
                    });
                }
                // callback
                cb(null, upload);
            },
            //   filename
            filename: function (_req, file, cb) {
                // generate uniq for pathname
                const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
                // ext
                const ext = path_1.default.extname(file.originalname).toLowerCase();
                // callback
                cb(null, name + "-" + uniqueSuffix + ext);
            },
        });
        //   file filter
        const fileFilter = (_req, file, cd) => {
            // cek
            if (allowMimeTypes.includes(file.mimetype)) {
                cd(null, true);
            }
            else {
                cd(new Error("Invalid file type"));
            }
        };
        // upload
        return (0, multer_1.default)({
            storage,
            fileFilter,
            limits: { fileSize: 2 * 1024 * 1024 }, // max 2MB
        });
    }
    //   delete file from request
    static async deleteFileFromRequest(filePaths) {
        // cek file
        if (!filePaths)
            return;
        // convert array if filePaths no array
        const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
        // delete file
        await Promise.all(paths.map(async (filePath) => {
            try {
                // cek file exist
                await (0, promises_1.access)(filePath);
                // delete file
                await (0, promises_1.unlink)(filePath);
                // cek console
                console.log("file deleted");
            }
            catch (error) {
                // cek console
                console.log(error);
            }
        }));
    }
    // delete file from path
    static async deleteFileFromPath(folder, files) {
        // cek path
        if (!folder || !files)
            return;
        const arrayfiles = Array.isArray(files) ? files : [files];
        try {
            await Promise.all(arrayfiles.map(async (file) => {
                const fullPath = path_1.default.join(__dirname, "../../public", env_1.ENV.PATH_TO_UPLOAD, folder, file);
                try {
                    // cek file exist
                    await (0, promises_1.access)(fullPath);
                    // delete file
                    await (0, promises_1.unlink)(fullPath);
                    // cek console
                    console.log("file deleted");
                }
                catch (error) {
                    // cek console
                    console.log(error);
                }
            }));
        }
        catch (error) {
            // cek console
            console.log(error);
        }
    }
}
exports.FileService = FileService;
