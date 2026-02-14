import express from "express";
import helmet from "helmet";
import cors from "cors";
import { apiKeyAuth } from "./middleware/auth";
import { rateLimiter } from "./middleware/rateLimit";
import negotiationsRouter from "./routes/negotiations";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(rateLimiter);

// Health check (no auth)
app.get("/health", (_req, res) => {
  res.json({ status: "ok", version: "0.1.0", timestamp: new Date().toISOString() });
});

// All API routes require auth
app.use("/api/v1", apiKeyAuth, negotiationsRouter);

app.listen(PORT, () => {
  console.log(`Haggle Protocol API v0.1.0 listening on port ${PORT}`);
});

export default app;
