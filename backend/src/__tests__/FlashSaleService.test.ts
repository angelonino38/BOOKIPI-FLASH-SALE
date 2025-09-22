import { FlashSaleService } from "../services/FlashSaleService";
import { pool } from "../config/database";
import { redisService } from "../config/redis";

// Mock dependencies
jest.mock("../config/database");
jest.mock("../config/redis");

const mockPool = pool as jest.Mocked<typeof pool>;
const mockRedisService = redisService as jest.Mocked<typeof redisService>;

describe("FlashSaleService", () => {
  afterAll(async () => {
    jest.resetAllMocks();
    if (typeof pool.end === "function") {
      await pool.end();
    }
  });
  let flashSaleService: FlashSaleService;

  beforeEach(() => {
    flashSaleService = new FlashSaleService();
    jest.clearAllMocks();
  });

  describe("getSaleStatus", () => {
    it("should return upcoming status when sale has not started", async () => {
      const mockSale = {
        id: "sale-1",
        start_time: new Date(Date.now() + 3600000), // 1 hour from now
        end_time: new Date(Date.now() + 7200000), // 2 hours from now
        available_stock: 100,
      };

      mockPool.query.mockResolvedValueOnce({
        rows: [mockSale],
        rowCount: 1,
        command: "SELECT",
      } as never);

      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);

      const result = await flashSaleService.getSaleStatus();

      expect(result.status).toBe("upcoming");
      expect(result.timeRemaining).toBeGreaterThan(0);
      expect(result.itemsRemaining).toBe(100);
    });

    it("should return active status when sale is currently running", async () => {
      const mockSale = {
        id: "sale-1",
        start_time: new Date(Date.now() - 1800000), // 30 minutes ago
        end_time: new Date(Date.now() + 1800000), // 30 minutes from now
        available_stock: 50,
      };

      mockPool.query.mockResolvedValueOnce({
        rows: [mockSale],
        rowCount: 1,
        command: "SELECT",
      } as never);

      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);

      const result = await flashSaleService.getSaleStatus();

      expect(result.status).toBe("active");
      expect(result.timeRemaining).toBeGreaterThan(0);
      expect(result.itemsRemaining).toBe(50);
    });

    it("should return ended status when sale has finished", async () => {
      const mockSale = {
        id: "sale-1",
        start_time: new Date(Date.now() - 7200000), // 2 hours ago
        end_time: new Date(Date.now() - 3600000), // 1 hour ago
        available_stock: 0,
      };

      mockPool.query.mockResolvedValueOnce({
        rows: [mockSale],
        rowCount: 1,
        command: "SELECT",
      } as never);

      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);

      const result = await flashSaleService.getSaleStatus();

      expect(result.status).toBe("ended");
      expect(result.itemsRemaining).toBe(0);
    });

    it("should return ended status when no sale found", async () => {
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "SELECT",
      } as never);

      const result = await flashSaleService.getSaleStatus();

      expect(result.status).toBe("ended");
    });
  });

  describe("attemptPurchase", () => {
    const mockUserId = "user-1";
    const mockSaleId = "sale-1";

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("should successfully process a valid purchase", async () => {
      // Mock sale is active
      mockPool.query.mockResolvedValueOnce({
        rows: [
          {
            id: mockSaleId,
            start_time: new Date(Date.now() - 1800000),
            end_time: new Date(Date.now() + 1800000),
            available_stock: 10,
          },
        ],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);
      // Mock user exists
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: mockUserId }],
        rowCount: 1,
        command: "SELECT",
      } as never);
      // Mock user has not purchased
      mockRedisService.hasUserPurchased.mockResolvedValue(false);
      // Mock lock acquisition
      mockRedisService.acquireLock.mockResolvedValue(true);
      // Mock stock info
      mockPool.query.mockResolvedValueOnce({
        rows: [{ available_stock: 10 }],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockRedisService.decrementWithLimit.mockResolvedValue(9);
      // Mock purchase creation
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: "purchase-1" }],
        rowCount: 1,
        command: "INSERT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 1,
        command: "UPDATE",
      } as never);
      mockRedisService.markUserPurchased.mockResolvedValue();
      mockRedisService.releaseLock.mockResolvedValue(true);

      const result = await flashSaleService.attemptPurchase({
        userId: mockUserId,
        saleId: mockSaleId,
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe("Purchase successful!");
      expect(result.purchaseId).toBe("purchase-1");
    });

    it("should reject purchase when user has already purchased", async () => {
      // Mock sale is active
      mockPool.query.mockResolvedValueOnce({
        rows: [
          {
            id: mockSaleId,
            start_time: new Date(Date.now() - 1800000),
            end_time: new Date(Date.now() + 1800000),
            available_stock: 10,
          },
        ],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);
      // Mock user exists
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: mockUserId }],
        rowCount: 1,
        command: "SELECT",
      } as never);
      // Mock user has already purchased
      mockRedisService.hasUserPurchased.mockResolvedValue(true);

      const result = await flashSaleService.attemptPurchase({
        userId: mockUserId,
        saleId: mockSaleId,
      });

      expect(result.success).toBe(false);
      expect(result.reason).toBe("already_purchased");
    });

    it("should reject purchase when sale is not active", async () => {
      // Mock sale is ended
      mockPool.query.mockResolvedValueOnce({
        rows: [
          {
            id: mockSaleId,
            start_time: new Date(Date.now() - 7200000),
            end_time: new Date(Date.now() - 3600000),
            available_stock: 0,
          },
        ],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);

      const result = await flashSaleService.attemptPurchase({
        userId: mockUserId,
        saleId: mockSaleId,
      });

      expect(result.success).toBe(false);
      expect(result.reason).toBe("sale_not_active");
    });

    it("should reject purchase when user does not exist", async () => {
      // Mock sale is active
      mockPool.query.mockResolvedValueOnce({
        rows: [
          {
            id: mockSaleId,
            start_time: new Date(Date.now() - 1800000),
            end_time: new Date(Date.now() + 1800000),
            available_stock: 10,
          },
        ],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);
      // Mock user does not exist
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "SELECT",
      } as never);

      const result = await flashSaleService.attemptPurchase({
        userId: "non-existent-user",
        saleId: mockSaleId,
      });

      expect(result.success).toBe(false);
      expect(result.reason).toBe("user_not_found");
    });

    it("should reject purchase when out of stock", async () => {
      // Mock sale is active
      mockPool.query.mockResolvedValueOnce({
        rows: [
          {
            id: mockSaleId,
            start_time: new Date(Date.now() - 1800000),
            end_time: new Date(Date.now() + 1800000),
            available_stock: 10,
          },
        ],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);
      // Mock user exists
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: mockUserId }],
        rowCount: 1,
        command: "SELECT",
      } as never);
      // Mock user has not purchased
      mockRedisService.hasUserPurchased.mockResolvedValue(false);
      // Mock lock acquisition
      mockRedisService.acquireLock.mockResolvedValue(true);
      // Mock stock info
      mockPool.query.mockResolvedValueOnce({
        rows: [{ available_stock: 10 }],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockRedisService.decrementWithLimit.mockResolvedValue(-1);
      mockRedisService.releaseLock.mockResolvedValue(true);

      const result = await flashSaleService.attemptPurchase({
        userId: mockUserId,
        saleId: mockSaleId,
      });

      expect(result.success).toBe(false);
      expect(result.reason).toBe("out_of_stock");
    });

    it("should reject purchase when unable to acquire lock", async () => {
      // Mock sale is active
      mockPool.query.mockResolvedValueOnce({
        rows: [
          {
            id: mockSaleId,
            start_time: new Date(Date.now() - 1800000),
            end_time: new Date(Date.now() + 1800000),
            available_stock: 10,
          },
        ],
        rowCount: 1,
        command: "SELECT",
      } as never);
      mockPool.query.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      } as never);
      // Mock user exists
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: mockUserId }],
        rowCount: 1,
        command: "SELECT",
      } as never);
      // Mock user has not purchased
      mockRedisService.hasUserPurchased.mockResolvedValue(false);
      // Mock lock acquisition fails
      mockRedisService.acquireLock.mockResolvedValue(false);

      const result = await flashSaleService.attemptPurchase({
        userId: mockUserId,
        saleId: mockSaleId,
      });

      expect(result.success).toBe(false);
      expect(result.message).toBe("System is busy, please try again");
    });
  });

  describe("checkUserPurchase", () => {
    it("should return true when user has purchased (Redis cache)", async () => {
      mockRedisService.hasUserPurchased.mockResolvedValue(true);

      const result = await flashSaleService.checkUserPurchase(
        "user-1",
        "sale-1"
      );

      expect(result).toBe(true);
      expect(mockRedisService.hasUserPurchased).toHaveBeenCalledWith(
        "user-1",
        "sale-1"
      );
    });

    it("should fallback to database when Redis cache miss", async () => {
      mockRedisService.hasUserPurchased.mockResolvedValue(false);
      mockPool.query.mockResolvedValueOnce({
        rows: [{ count: "1" }],
        rowCount: 1,
        command: "SELECT",
      } as never);

      const result = await flashSaleService.checkUserPurchase(
        "user-1",
        "sale-1"
      );

      expect(result).toBe(true);
    });

    it("should return false when user has not purchased", async () => {
      mockRedisService.hasUserPurchased.mockResolvedValue(false);
      mockPool.query.mockResolvedValueOnce({
        rows: [{ count: "0" }],
        rowCount: 1,
        command: "SELECT",
      } as never);

      const result = await flashSaleService.checkUserPurchase(
        "user-1",
        "sale-1"
      );

      expect(result).toBe(false);
    });
  });
});
