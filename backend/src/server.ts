import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import { config } from "./config/config";
import { testConnection } from "./config/database";
import { redisService } from "./config/redis";
import routes from "./routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

class Server {
  private app: express.Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = config.server.port;
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(helmet());

    // CORS configuration
    this.app.use(
      cors({
        origin:
          process.env.NODE_ENV === "production"
            ? ["https://yourdomain.com"]
            : ["http://localhost:3000", "http://localhost:5173"],
        credentials: true,
      })
    );

    // Compression middleware
    this.app.use(compression());

    // Body parsing middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Request logging
    this.app.use((req, res, next) => {
      console.log(
        `${new Date().toISOString()} - ${req.method} ${req.path} - ${req.ip}`
      );
      next();
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use("/api", routes);

    // Root endpoint
    this.app.get("/", (req, res) => {
      res.json({
        success: true,
        message: "Flash Sale API",
        version: "1.0.0",
        endpoints: {
          health: "/api/health",
          sale: {
            status: "GET /api/sale/status",
            purchase: "POST /api/sale/purchase",
            checkPurchase: "GET /api/sale/:saleId/purchase/:userId",
          },
          users: {
            create: "POST /api/users",
            getAll: "GET /api/users",
            getById: "GET /api/users/:userId",
            getByEmail: "GET /api/users/email/:email",
            update: "PUT /api/users/:userId",
            delete: "DELETE /api/users/:userId",
          },
        },
      });
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);

    // Global error handler
    this.app.use(errorHandler);
  }

  private async initializeServices(): Promise<void> {
    try {
      // Test database connection
      await testConnection();

      // Connect to Redis
      await redisService.connect();

      console.log("✅ All services initialized successfully");
    } catch (error) {
      console.error("❌ Failed to initialize services:", error);
      process.exit(1);
    }
  }

  public async start(): Promise<void> {
    try {
      // Initialize services
      await this.initializeServices();

      // Start server
      this.app.listen(this.port, () => {
        console.log(`🚀 Server running on port ${this.port}`);
        console.log(`📊 Environment: ${config.server.nodeEnv}`);
        console.log(`🔗 API Base URL: http://localhost:${this.port}/api`);
        console.log(
          `⏰ Flash Sale Period: ${config.flashSale.startTime.toISOString()} - ${config.flashSale.endTime.toISOString()}`
        );
      });
    } catch (error) {
      console.error("Failed to start server:", error);
      process.exit(1);
    }
  }

  public async stop(): Promise<void> {
    try {
      await redisService.disconnect();
      console.log("✅ Server stopped gracefully");
    } catch (error) {
      console.error("Error stopping server:", error);
    }
  }
}

// Create and start server
const server = new Server();

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Received SIGINT, shutting down gracefully...");
  await server.stop();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n🛑 Received SIGTERM, shutting down gracefully...");
  await server.stop();
  process.exit(0);
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Start the server
server.start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
