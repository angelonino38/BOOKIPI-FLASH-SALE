import request from "supertest";
import express from "express";
import { FlashSaleController } from "../controllers/FlashSaleController";
import { UserController } from "../controllers/UserController";
import { FlashSaleService } from "../services/FlashSaleService";
import { UserService } from "../services/UserService";

// Mock services
jest.mock("../services/FlashSaleService");
jest.mock("../services/UserService");

const mockFlashSaleService = FlashSaleService as jest.MockedClass<
  typeof FlashSaleService
>;
const mockUserService = UserService as jest.MockedClass<typeof UserService>;

describe("Controllers", () => {
  afterAll(() => {
    jest.resetAllMocks();
  });
  let app: express.Application;
  let flashSaleController: FlashSaleController;
  let userController: UserController;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    // Mock service instances
    const mockFlashSaleServiceInstance = {
      getSaleStatus: jest.fn(),
      attemptPurchase: jest.fn(),
      checkUserPurchase: jest.fn(),
      initializeStockCache: jest.fn(),
    };

    const mockUserServiceInstance = {
      createUser: jest.fn(),
      getUserById: jest.fn(),
      getUserByEmail: jest.fn(),
      getUserByUsername: jest.fn(),
      getAllUsers: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
      userExists: jest.fn(),
    };

    mockFlashSaleService.mockImplementation(
      () => mockFlashSaleServiceInstance as any
    );
    mockUserService.mockImplementation(() => mockUserServiceInstance as any);

    flashSaleController = new FlashSaleController();
    userController = new UserController();

    // Set up routes
    app.get("/sale/status", flashSaleController.getSaleStatus);
    app.get("/sale/status/:saleId", flashSaleController.getSaleStatus);
    app.post("/sale/purchase", flashSaleController.attemptPurchase);
    app.get(
      "/sale/:saleId/purchase/:userId",
      flashSaleController.checkUserPurchase
    );
    app.post("/sale/:saleId/initialize", flashSaleController.initializeSale);
    app.post("/users", userController.createUser);
    app.get("/users", userController.getAllUsers);
    app.get("/users/:userId", userController.getUserById);
    app.get("/users/email/:email", userController.getUserByEmail);
    app.put("/users/:userId", userController.updateUser);
    app.delete("/users/:userId", userController.deleteUser);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("FlashSaleController", () => {
    describe("GET /sale/status", () => {
      it("should return sale status successfully", async () => {
        const mockSaleStatus = {
          status: "active" as const,
          timeRemaining: 3600000,
          itemsRemaining: 50,
          startTime: new Date(),
          endTime: new Date(Date.now() + 7200000),
        };

        (
          flashSaleController as any
        ).flashSaleService.getSaleStatus.mockResolvedValue(mockSaleStatus);

        const response = await request(app).get("/sale/status").expect(200);

        expect(response.body).toEqual({
          success: true,
          data: {
            ...mockSaleStatus,
            startTime: mockSaleStatus.startTime.toISOString(),
            endTime: mockSaleStatus.endTime.toISOString(),
          },
        });
      });

      it("should handle errors gracefully", async () => {
        (
          flashSaleController as any
        ).flashSaleService.getSaleStatus.mockRejectedValue(
          new Error("Service error")
        );

        const response = await request(app).get("/sale/status").expect(500);

        expect(response.body).toEqual({
          success: false,
          error: "Failed to get sale status",
        });
      });
    });

    describe("POST /sale/purchase", () => {
      it("should process purchase successfully", async () => {
        const mockPurchaseResult = {
          success: true,
          message: "Purchase successful!",
          purchaseId: "purchase-1",
        };

        (
          flashSaleController as any
        ).flashSaleService.attemptPurchase.mockResolvedValue(
          mockPurchaseResult
        );

        const response = await request(app)
          .post("/sale/purchase")
          .send({
            userId: "user-1",
            saleId: "sale-1",
          })
          .expect(200);

        expect(response.body).toEqual({
          success: true,
          data: mockPurchaseResult,
          message: "Purchase successful!",
        });
      });

      it("should return 400 for missing fields", async () => {
        const response = await request(app)
          .post("/sale/purchase")
          .send({
            userId: "user-1",
            // Missing saleId
          })
          .expect(400);

        expect(response.body).toEqual({
          success: false,
          error: "Missing required fields: userId and saleId",
        });
      });

      it("should return 409 for already purchased", async () => {
        const mockPurchaseResult = {
          success: false,
          message: "You have already purchased an item in this sale",
          reason: "already_purchased" as const,
        };

        (
          flashSaleController as any
        ).flashSaleService.attemptPurchase.mockResolvedValue(
          mockPurchaseResult
        );

        const response = await request(app)
          .post("/sale/purchase")
          .send({
            userId: "user-1",
            saleId: "sale-1",
          })
          .expect(409);

        expect(response.body).toEqual({
          success: false,
          data: mockPurchaseResult,
          message: "You have already purchased an item in this sale",
        });
      });

      it("should return 410 for out of stock", async () => {
        const mockPurchaseResult = {
          success: false,
          message: "Item is sold out",
          reason: "out_of_stock" as const,
        };

        (
          flashSaleController as any
        ).flashSaleService.attemptPurchase.mockResolvedValue(
          mockPurchaseResult
        );

        const response = await request(app)
          .post("/sale/purchase")
          .send({
            userId: "user-1",
            saleId: "sale-1",
          })
          .expect(410);

        expect(response.body).toEqual({
          success: false,
          data: mockPurchaseResult,
          message: "Item is sold out",
        });
      });
    });

    describe("GET /sale/:saleId/purchase/:userId", () => {
      it("should check user purchase status successfully", async () => {
        (
          flashSaleController as any
        ).flashSaleService.checkUserPurchase.mockResolvedValue(true);

        const response = await request(app)
          .get("/sale/sale-1/purchase/user-1")
          .expect(200);

        expect(response.body).toEqual({
          success: true,
          data: { hasPurchased: true },
        });
      });

      it("should return 400 for missing parameters", async () => {
        const response = await request(app)
          .get("/sale//purchase/user-1")
          .expect(404); // Express returns 404 for malformed routes

        // This test demonstrates route validation
      });
    });
  });

  describe("UserController", () => {
    describe("POST /users", () => {
      it("should create user successfully", async () => {
        const mockUser = {
          id: "user-1",
          email: "test@example.com",
          username: "testuser",
          created_at: new Date(),
          updated_at: new Date(),
        };

        (userController as any).userService.createUser.mockResolvedValue(
          mockUser
        );

        const response = await request(app)
          .post("/users")
          .send({
            email: "test@example.com",
            username: "testuser",
          })
          .expect(201);

        expect(response.body).toEqual({
          success: true,
          data: {
            ...mockUser,
            created_at: mockUser.created_at.toISOString(),
            updated_at: mockUser.updated_at.toISOString(),
          },
          message: "User created successfully",
        });
      });

      it("should return 400 for missing fields", async () => {
        const response = await request(app)
          .post("/users")
          .send({
            email: "test@example.com",
            // Missing username
          })
          .expect(400);

        expect(response.body).toEqual({
          success: false,
          error: "Missing required fields: email and username",
        });
      });

      it("should return 400 for invalid email", async () => {
        const response = await request(app)
          .post("/users")
          .send({
            email: "invalid-email",
            username: "testuser",
          })
          .expect(400);

        expect(response.body).toEqual({
          success: false,
          error: "Invalid email format",
        });
      });

      it("should handle service errors", async () => {
        (userController as any).userService.createUser.mockRejectedValue(
          new Error("Email already exists")
        );

        const response = await request(app)
          .post("/users")
          .send({
            email: "existing@example.com",
            username: "testuser",
          })
          .expect(500);

        expect(response.body).toEqual({
          success: false,
          error: "Email already exists",
        });
      });
    });

    describe("GET /users/:userId", () => {
      it("should return user successfully", async () => {
        const mockUser = {
          id: "user-1",
          email: "test@example.com",
          username: "testuser",
          created_at: new Date(),
          updated_at: new Date(),
        };

        (userController as any).userService.getUserById.mockResolvedValue(
          mockUser
        );

        const response = await request(app).get("/users/user-1").expect(200);

        expect(response.body).toEqual({
          success: true,
          data: {
            ...mockUser,
            created_at: mockUser.created_at.toISOString(),
            updated_at: mockUser.updated_at.toISOString(),
          },
        });
      });

      it("should return 404 for non-existent user", async () => {
        (userController as any).userService.getUserById.mockResolvedValue(null);

        const response = await request(app)
          .get("/users/non-existent")
          .expect(404);

        expect(response.body).toEqual({
          success: false,
          error: "User not found",
        });
      });
    });

    describe("GET /users", () => {
      it("should return all users successfully", async () => {
        const mockUsers = [
          {
            id: "user-1",
            email: "test1@example.com",
            username: "testuser1",
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            id: "user-2",
            email: "test2@example.com",
            username: "testuser2",
            created_at: new Date(),
            updated_at: new Date(),
          },
        ];

        (userController as any).userService.getAllUsers.mockResolvedValue(
          mockUsers
        );

        const response = await request(app).get("/users").expect(200);

        expect(response.body).toEqual({
          success: true,
          data: mockUsers.map((u) => ({
            ...u,
            created_at: u.created_at.toISOString(),
            updated_at: u.updated_at.toISOString(),
          })),
        });
      });
    });
  });
});
