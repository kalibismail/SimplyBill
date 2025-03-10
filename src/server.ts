import express, { Request, Response } from "express";

const app = express();
const port = process.env.port || 3000;

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("Hello, TypeScript Express server!");
});

app.post("/sellers/create", (req: Request, res: Response) => {
  res.send("test");
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

export default app;
