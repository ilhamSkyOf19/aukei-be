"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const scheduler_controller_1 = require("../controllers/scheduler.controller");
const cron_middleware_1 = require("../middlewares/cron.middleware");
const schedulerRoute = (0, express_1.Router)();
schedulerRoute.post("/update-tempo-overdue", cron_middleware_1.verifyCronSecretMiddleware, scheduler_controller_1.SchedulerControllers.updateTempoOverdue);
exports.default = schedulerRoute;
