// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { installLekkaApi } from "../src/api";

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Manus terminates HTTPS at its ingress and forwards the original client address.
  app.set("trust proxy", 1);
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "blob:", "https://d36hbw14aib5lz.cloudfront.net"],
      mediaSrc: ["'self'", "https://d36hbw14aib5lz.cloudfront.net"],
      connectSrc: ["'self'", "https:", "wss:"], frameAncestors: ["'self'", "https:"]
    } }, crossOriginEmbedderPolicy: false, frameguard: false
  }));
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // Install authenticated Lekka JSON routes before development and production SPA fallbacks.
  const lekkaApi = installLekkaApi(app);
  app.get("/health/ready", (_req, res) => lekkaApi.getReady()
    ? res.json({ status: "ready" })
    : res.status(503).json({ status: "not_ready" }));
  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on port ${port}`);
    void lekkaApi.initialize();
  });
}

startServer().catch(error => { console.error(error); process.exit(1); });
