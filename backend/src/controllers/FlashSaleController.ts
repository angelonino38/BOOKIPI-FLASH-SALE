import { Request, Response } from "express";
import { FlashSaleService } from "../services/FlashSaleService";
import {
  ApiResponse,
  PurchaseRequest,
  SaleStatus,
  PurchaseResult,
} from "../types";

export class FlashSaleController {
  private flashSaleService: FlashSaleService;

  constructor() {
    this.flashSaleService = new FlashSaleService();
  }

  getSaleStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const { saleId } = req.params;

      const saleStatus: SaleStatus = await this.flashSaleService.getSaleStatus(
        saleId
      );

      const response: ApiResponse<SaleStatus> = {
        success: true,
        data: saleStatus,
      };

      res.json(response);
    } catch (error) {
      console.error("Error getting sale status:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to get sale status",
      };
      res.status(500).json(response);
    }
  };

  attemptPurchase = async (req: Request, res: Response): Promise<void> => {
    try {
      const purchaseRequest: PurchaseRequest = req.body;

      // Validate request
      if (!purchaseRequest.userId || !purchaseRequest.saleId) {
        const response: ApiResponse = {
          success: false,
          error: "Missing required fields: userId and saleId",
        };
        res.status(400).json(response);
        return;
      }

      const purchaseResult: PurchaseResult =
        await this.flashSaleService.attemptPurchase(purchaseRequest);

      const response: ApiResponse<PurchaseResult> = {
        success: purchaseResult.success,
        data: purchaseResult,
        message: purchaseResult.message,
      };

      // Set appropriate HTTP status code
      const statusCode = purchaseResult.success
        ? 200
        : purchaseResult.reason === "sale_not_active"
        ? 400
        : purchaseResult.reason === "already_purchased"
        ? 409
        : purchaseResult.reason === "out_of_stock"
        ? 410
        : purchaseResult.reason === "user_not_found"
        ? 404
        : 500;

      res.status(statusCode).json(response);
    } catch (error) {
      console.error("Error attempting purchase:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to process purchase attempt",
      };
      res.status(500).json(response);
    }
  };

  checkUserPurchase = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, saleId } = req.params;

      if (!userId || !saleId) {
        const response: ApiResponse = {
          success: false,
          error: "Missing required parameters: userId and saleId",
        };
        res.status(400).json(response);
        return;
      }

      const hasPurchased = await this.flashSaleService.checkUserPurchase(
        userId,
        saleId
      );

      const response: ApiResponse<{ hasPurchased: boolean }> = {
        success: true,
        data: { hasPurchased },
      };

      res.json(response);
    } catch (error) {
      console.error("Error checking user purchase:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to check user purchase status",
      };
      res.status(500).json(response);
    }
  };

  initializeSale = async (req: Request, res: Response): Promise<void> => {
    try {
      const { saleId } = req.params;

      await this.flashSaleService.initializeStockCache(saleId);

      const response: ApiResponse = {
        success: true,
        message: "Sale initialized successfully",
      };

      res.json(response);
    } catch (error) {
      console.error("Error initializing sale:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to initialize sale",
      };
      res.status(500).json(response);
    }
  };
}
