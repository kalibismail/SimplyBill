import express from "express";
import router from "./routes";
import path from "path";
import cors from "cors";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173", // Allow Vite frontend
    methods: ["GET", "POST", "PATCH", "DELETE"], // Allow required methods
    allowedHeaders: ["Content-Type", "Authorization"], // Allow headers used in requests
  })
);

app.use(express.json());
app.use("/", router);
app.use(express.static(path.join(__dirname, "dist")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist/index.html"));
});
export default app;
