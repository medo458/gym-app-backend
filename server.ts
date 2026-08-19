import "dotenv/config";
import express from "express";
import { connectDB } from "./src/config/db";
import authRoutes from "./src/routes/auth.routes"
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

connectDB();

app.use("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});
app.use("/api/auth", authRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
