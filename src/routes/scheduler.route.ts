import { Router } from "express";
import { SchedulerControllers } from "../controllers/scheduler.controller";
import { verifyCronSecretMiddleware } from "../middlewares/cron.middleware";

const schedulerRoute: Router = Router();

schedulerRoute.post(
  "/update-tempo-overdue",
  // verifyCronSecretMiddleware,
  SchedulerControllers.updateTempoOverdue,
);

export default schedulerRoute;
