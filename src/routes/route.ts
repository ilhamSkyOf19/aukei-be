import { Router } from "express";

const appRoute: Router = Router();

// global route
appRoute.use("/", (req, res) => {
  res.json({
    message: "Hello World",
  });
});

export default appRoute;
