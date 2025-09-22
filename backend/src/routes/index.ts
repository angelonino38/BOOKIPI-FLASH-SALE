import { Router } from "express";
import { FlashSaleController } from "../controllers/FlashSaleController";
import { UserController } from "../controllers/UserController";
import {
  validateRequest,
  validateParams,
  createUserSchema,
  purchaseRequestSchema,
  userIdSchema,
  saleIdSchema,
  userEmailSchema,
  updateUserSchema,
} from "../middleware/validation";
import {
  generalRateLimiter,
  purchaseRateLimiter,
  statusRateLimiter,
  userCreationRateLimiter,
} from "../middleware/rateLimiter";

const router = Router();
const flashSaleController = new FlashSaleController();
const userController = new UserController();

// Health check endpoint
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Flash Sale API is running",
    timestamp: new Date().toISOString(),
  });
});

// Flash Sale routes
router.get(
  "/sale/status",
  statusRateLimiter,
  flashSaleController.getSaleStatus
);
router.get(
  "/sale/status/:saleId",
  statusRateLimiter,
  validateParams(saleIdSchema),
  flashSaleController.getSaleStatus
);
router.post(
  "/sale/purchase",
  purchaseRateLimiter,
  validateRequest(purchaseRequestSchema),
  flashSaleController.attemptPurchase
);
router.get(
  "/sale/:saleId/purchase/:userId",
  generalRateLimiter,
  validateParams(saleIdSchema),
  validateParams(userIdSchema),
  flashSaleController.checkUserPurchase
);
router.post(
  "/sale/:saleId/initialize",
  generalRateLimiter,
  validateParams(saleIdSchema),
  flashSaleController.initializeSale
);

// User routes
router.post(
  "/users",
  userCreationRateLimiter,
  validateRequest(createUserSchema),
  userController.createUser
);
router.get("/users", generalRateLimiter, userController.getAllUsers);
router.get(
  "/users/:userId",
  generalRateLimiter,
  validateParams(userIdSchema),
  userController.getUserById
);
router.get(
  "/users/email/:email",
  generalRateLimiter,
  validateParams(userEmailSchema),
  userController.getUserByEmail
);
router.put(
  "/users/:userId",
  generalRateLimiter,
  validateParams(userIdSchema),
  validateRequest(updateUserSchema),
  userController.updateUser
);
router.delete(
  "/users/:userId",
  generalRateLimiter,
  validateParams(userIdSchema),
  userController.deleteUser
);

export default router;




