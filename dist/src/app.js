"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
// dotenv
dotenv_1.default.config();
const express_1 = __importDefault(require("express"));
const body_parser_1 = __importDefault(require("body-parser"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const route_1 = __importDefault(require("./routes/route"));
const error_middleware_1 = require("./middlewares/error.middleware");
const path_1 = __importDefault(require("path"));
// initialize express app
const app = (0, express_1.default)();
// trust proxy (perlu untuk express-rate-limit di belakang reverse proxy)
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path_1.default.join(__dirname, "utils", "views"));
// global origin
app.use((0, cors_1.default)({
    origin: true,
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
}));
app.use(body_parser_1.default.json());
app.use(body_parser_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
// static (pakai __dirname biar nggak bergantung ke process.cwd())
app.use(express_1.default.static(path_1.default.join(__dirname, "..", "public")));
// routes
app.use("/", route_1.default);
// error handle
app.use(error_middleware_1.errorMiddleware);
// export app
exports.default = app;
