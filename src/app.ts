import express from "express";
import router from "./routes";
import path from "path";

const app = express();

app.use(express.json());
app.use("/", router);
app.use(express.static(path.join(__dirname, "dist")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist/index.html"));
});
export default app;
