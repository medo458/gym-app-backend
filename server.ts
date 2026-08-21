import "dotenv/config";
import express from "express";
import { connectDB } from "./src/config/db";
import swaggerUi from "swagger-ui-express";
import { specs } from "./src/config/swaggerdoc";
import { logger } from "./src/middleware/logger.middleware";
import authRoutes from "./src/routes/auth.routes"
import sessionRoutes from "./src/routes/session.routes";
import bookingRoutes from "./src/routes/booking.routes";
import waitlistRoutes from "./src/routes/waitlist.routes";
import dashboardRoutes from "./src/routes/dashboard.routes";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(logger);


app.get("/", (_req, res) => {
  res.status(200).json({
    message: "Gym Booking API is running",
    endpoints: {
      health: "/health",
      docs: "/api-use",
      swaggerJson: "/api-use/swagger.json",
    },
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api-use/swagger.json", (_req, res) => {
  res.status(200).json(specs);
});

app.use("/api-use", swaggerUi.serve, swaggerUi.setup(specs));
app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/waitlist", waitlistRoutes);
app.use("/api/dashboard", dashboardRoutes);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is sailing at http://localhost:${PORT}`);
  });
});