"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyCronSecretMiddleware = void 0;
const env_1 = require("../utils/env/env");
const verifyCronSecretMiddleware = (req, res, next) => {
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
    if (secret !== env_1.ENV.SECRET_KEY_CRON) {
        return res.status(401).json({
            success: false,
            message: "Invalid cron secret.",
        });
    }
    next();
};
exports.verifyCronSecretMiddleware = verifyCronSecretMiddleware;
