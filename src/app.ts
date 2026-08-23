import dotenv from "dotenv";
// dotenv
dotenv.config();

import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import cookieParser from "cookie-parser";
import appRoute from "./routes/route";
import { errorMiddleware } from "./middlewares/error.middleware";
import path from "path";

// initialize express app
const app = express();

// trust proxy (perlu untuk express-rate-limit di belakang reverse proxy)
app.set("trust proxy", 1);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "utils", "views"));

// global origin
app.use(
  cors({
    origin: ["https://aukei.my.id", "http://localhost:5173"],
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
  }),
);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());

// static (pakai __dirname biar nggak bergantung ke process.cwd())
app.use(express.static(path.join(__dirname, "..", "public")));

// routes
app.use("/", appRoute);

// error handle
app.use(errorMiddleware);

// export app
export default app;
