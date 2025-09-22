import request from "supertest";
import express from "express";
import { FlashSaleController } from "../controllers/FlashSaleController";
import { UserController } from "../controllers/UserController";
import { FlashSaleService } from "../services/FlashSaleService";
import { UserService } from "../services/UserService";
import { pool } from "../config/database";
import { redisService } from "../config/redis";

// Mock dependencies for stress testing
jest.mock("../config/database");
jest.mock("../config/redis");

const mockPool = pool as jest.Mocked<typeof pool>;
const mockRedisService = redisService as jest.Mocked<typeof redisService>;

describe("Stress Tests", () => {
  // Global stock counter for all tests
  let app: express.Application;
  let flashSaleService: FlashSaleService;
  let userService: UserService;
  let stockCounter: number;

  beforeEach(() => {
    stockCounter = 100;
    app = express();
    app.use(express.json());

    // Set up routes
    const flashSaleController = new FlashSaleController();
    const userController = new UserController();

    app.post("/users", userController.createUser);
    app.post("/sale/purchase", flashSaleController.attemptPurchase);
    app.get("/sale/status", flashSaleController.getSaleStatus);

    flashSaleService = new FlashSaleService();
    userService = new UserService();

    jest.clearAllMocks();
  });

  describe("Concurrent User Creation", () => {
    it("should handle 100 concurrent user creations", async () => {
      const numberOfUsers = 100;
      const userPromises = [];

      // Mock successful user creation
      (mockPool.query as any).mockResolvedValue({
        rows: [
          {
            id: "user-1",
            email: "test@example.com",
            username: "testuser",
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
        command: "INSERT",
      } as any);

      for (let i = 0; i < numberOfUsers; i++) {
        userPromises.push(
          request(app)
            .post("/users")
            .send({
              email: `user${i}@example.com`,
              username: `user${i}`,
            })
        );
      }

      const startTime = Date.now();
      const responses = await Promise.all(userPromises);
      const endTime = Date.now();

      // Verify all requests completed
      expect(responses).toHaveLength(numberOfUsers);

      // Check response times (should be reasonable)
      const responseTime = endTime - startTime;
      console.log(
        `100 concurrent user creations completed in ${responseTime}ms`
      );
      expect(responseTime).toBeLessThan(10000); // Should complete within 10 seconds

      // Verify all responses are successful
      const successfulResponses = responses.filter(
        (response) => response.status === 201
      );
      expect(successfulResponses).toHaveLength(numberOfUsers);
    }, 30000);
  });

  describe("Concurrent Purchase Attempts", () => {
    beforeEach(() => {
      // Mock sale is active
      // Context-aware mock for pool.query
      stockCounter = 100;
      (mockPool.query as any).mockImplementation((sql: string) => {
        if (sql.includes("INSERT INTO users")) {
          // Simulate successful user creation
          return Promise.resolve({
            rows: [
              {
                id: `user-${Math.random()}`,
                email: "test@example.com",
                username: "testuser",
                created_at: new Date(),
                updated_at: new Date(),
              },
            ],
            rowCount: 1,
            command: "INSERT",
          });
        } else if (sql.includes("FROM flash_sales")) {
          // Sale is active
          return Promise.resolve({
            rows: [
              {
                id: "sale-1",
                start_time: new Date(Date.now() - 1800000),
                end_time: new Date(Date.now() + 1800000),
                available_stock: stockCounter,
              },
            ],
            rowCount: 1,
            command: "SELECT",
          });
        } else if (sql.includes("FROM users")) {
          // User exists
          return Promise.resolve({
            rows: [{ id: "user-1" }],
            rowCount: 1,
            command: "SELECT",
          });
        } else if (sql.includes("UPDATE flash_sales")) {
          // Decrement stock
          stockCounter = Math.max(0, stockCounter - 1);
          return Promise.resolve({
            rows: [],
            rowCount: 1,
            command: "UPDATE",
          });
        } else if (sql.includes("INSERT INTO purchases")) {
          // Create purchase
          return Promise.resolve({
            rows: [{ id: `purchase-${Math.random()}` }],
            rowCount: 1,
            command: "INSERT",
          });
        } else if (sql.includes("FROM purchases")) {
          // No previous purchases
          return Promise.resolve({
            rows: [],
            rowCount: 0,
            command: "SELECT",
          });
        }
        // Default: always return a valid result object
        return Promise.resolve({ rows: [], rowCount: 0, command: "SELECT" });
      });
      mockRedisService.hasUserPurchased.mockResolvedValue(false);
      mockRedisService.acquireLock.mockResolvedValue(true);
      mockRedisService.decrementWithLimit.mockImplementation(() => {
        if (stockCounter > 0) {
          stockCounter--;
          return Promise.resolve(stockCounter);
        } else {
          return Promise.resolve(-1);
        }
      });
      mockRedisService.releaseLock.mockResolvedValue(true);
      mockRedisService.markUserPurchased.mockResolvedValue();
    });

    it("should handle 500 concurrent purchase attempts with limited stock", async () => {
      const numberOfAttempts = 500;
      const purchasePromises = [];

      const startTime = Date.now();

      for (let i = 0; i < numberOfAttempts; i++) {
        purchasePromises.push(
          request(app)
            .post("/sale/purchase")
            .send({
              userId: `user-${i}`,
              saleId: "sale-1",
            })
        );
      }

      const responses = await Promise.all(purchasePromises);
      const endTime = Date.now();

      // Verify all requests completed
      expect(responses).toHaveLength(numberOfAttempts);

      // Check response times
      const responseTime = endTime - startTime;
      console.log(
        `500 concurrent purchase attempts completed in ${responseTime}ms`
      );
      expect(responseTime).toBeLessThan(15000); // Should complete within 15 seconds

      // Analyze results
      const successfulPurchases = responses.filter(
        (response) => response.status === 200 && response.body.success
      );
      const outOfStockResponses = responses.filter(
        (response) =>
          response.status === 410 ||
          response.body.data?.reason === "out_of_stock"
      );
      const busyResponses = responses.filter(
        (response) =>
          response.body.message?.includes("busy") ||
          response.body.message?.includes("try again")
      );

      console.log(`Successful purchases: ${successfulPurchases.length}`);
      console.log(`Out of stock responses: ${outOfStockResponses.length}`);
      console.log(`Busy responses: ${busyResponses.length}`);

      // Verify no overselling occurred
      expect(successfulPurchases.length).toBeLessThanOrEqual(100); // Stock limit

      // Verify system handled concurrency properly
      const totalResponses =
        successfulPurchases.length +
        outOfStockResponses.length +
        busyResponses.length;
      expect(totalResponses).toBeGreaterThan(0);
    }, 30000);

    it("should prevent overselling with race conditions", async () => {
      const numberOfAttempts = 200;
      const purchasePromises = [];
      // Reset stock to 10 for this test
      stockCounter = 10;
      for (let i = 0; i < numberOfAttempts; i++) {
        purchasePromises.push(
          request(app)
            .post("/sale/purchase")
            .send({
              userId: `user-${i}`,
              saleId: "sale-1",
            })
        );
      }
      const startTime = Date.now();
      const responses = await Promise.all(purchasePromises);
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      console.log(
        `200 concurrent attempts with 10 items completed in ${responseTime}ms`
      );
      const successfulPurchases = responses.filter(
        (response) => response.status === 200 && response.body.success
      );
      console.log(
        `Successful purchases with 10 items stock: ${successfulPurchases.length}`
      );
      // Critical: No overselling should occur
      expect(successfulPurchases.length).toBeLessThanOrEqual(10);
      // Verify system integrity
      expect(successfulPurchases.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe("High Frequency Status Checks", () => {
    it("should handle 1000 concurrent status check requests", async () => {
      const numberOfRequests = 1000;
      const startTime = Date.now();
      const statusPromises = [];
      for (let i = 0; i < numberOfRequests; i++) {
        statusPromises.push(request(app).get("/sale/status"));
      }
      const responses = await Promise.all(statusPromises);
      const endTime = Date.now();
      expect(responses).toHaveLength(numberOfRequests);
      const responseTime = endTime - startTime;
      console.log(
        `1000 concurrent status checks completed in ${responseTime}ms`
      );
      expect(responseTime).toBeLessThan(10000); // Should complete within 10 seconds
      // Verify all responses are successful
      const successfulResponses = responses.filter(
        (response) => response.status === 200
      );
      expect(successfulResponses).toHaveLength(numberOfRequests);
    }, 30000);
  });

  describe("Mixed Load Test", () => {
    it("should handle mixed concurrent operations", async () => {
      const operations = 100;
      const promises = [];
      const startTime = Date.now();
      // Mix of operations: 40% user creation, 40% purchase attempts, 20% status checks
      for (let i = 0; i < operations; i++) {
        const operationType = i % 10;
        if (operationType < 4) {
          // User creation
          promises.push(
            request(app)
              .post("/users")
              .send({
                email: `user${i}@example.com`,
                username: `user${i}`,
              })
          );
        } else if (operationType < 8) {
          // Purchase attempt
          promises.push(
            request(app)
              .post("/sale/purchase")
              .send({
                userId: `user-${i}`,
                saleId: "sale-1",
              })
          );
        } else {
          // Status check
          promises.push(request(app).get("/sale/status"));
        }
      }
      const responses = await Promise.all(promises);
      const endTime = Date.now();
      expect(responses).toHaveLength(operations);
      const responseTime = endTime - startTime;
      console.log(
        `Mixed load test (${operations} operations) completed in ${responseTime}ms`
      );
      expect(responseTime).toBeLessThan(15000); // Should complete within 15 seconds
      // Verify system handled mixed load properly
      const successfulResponses = responses.filter(
        (response) => response.status < 500
      );
      expect(successfulResponses.length).toBeGreaterThan(operations * 0.9); // 90% success rate
    }, 30000);
  });
});
