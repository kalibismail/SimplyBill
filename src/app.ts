import express from "express";
import router from "./routes";

const app = express();

app.use(express.json());
app.use("/", router); // All routes will be prefixed with /api
// CHANGE SERVER
export default app;
