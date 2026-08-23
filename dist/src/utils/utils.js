"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateImgUrl = void 0;
const env_1 = require("./env/env");
const generateImgUrl = (params) => {
    return `${env_1.ENV.BASE_URL}/uploads/${params.folderPath}/${params.filename}`;
};
exports.generateImgUrl = generateImgUrl;
