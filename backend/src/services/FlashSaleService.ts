import { pool } from "../config/database";
import { redisService } from "../config/redis";
import { config } from "../config/config";
import {
  FlashSale,
  SaleStatus,
  PurchaseResult,
  PurchaseRequest,
} from "../types";
import { v4 as uuidv4 } from "uuid";

export class FlashSaleService {
  private readonly SALE_LOCK_TTL = 10000; // 10 seconds
  private readonly PURCHASE_LOCK_TTL = 5000; // 5 seconds

  async getSaleStatus(saleId?: string): Promise<SaleStatus> {
    try {
      const query = `
        SELECT fs.*, p.available_stock 
        FROM flash_sales fs
        JOIN products p ON fs.product_id = p.id
        WHERE fs.id = $1 OR $1 IS NULL
        ORDER BY fs.created_at DESC
        LIMIT 1
      `;

      const result = await pool.query(query, [saleId]);

      if (result.rows.length === 0) {
        return { status: "ended" };
      }

      const sale = result.rows[0];
      const now = new Date();
      const startTime = new Date(sale.start_time);
      const endTime = new Date(sale.end_time);

      // Update sale status if needed
      if (now < startTime) {
        await this.updateSaleStatus(sale.id, "upcoming");
        return {
          status: "upcoming",
          timeRemaining: startTime.getTime() - now.getTime(),
          itemsRemaining: sale.available_stock,
          startTime,
          endTime,
        };
      } else if (now >= startTime && now <= endTime) {
        await this.updateSaleStatus(sale.id, "active");
        return {
          status: "active",
          timeRemaining: endTime.getTime() - now.getTime(),
          itemsRemaining: sale.available_stock,
          startTime,
          endTime,
        };
      } else {
        await this.updateSaleStatus(sale.id, "ended");
        return {
          status: "ended",
          itemsRemaining: sale.available_stock,
          startTime,
          endTime,
        };
      }
    } catch (error) {
      console.error("Error getting sale status:", error);
      throw new Error("Failed to get sale status");
    }
  }

  async attemptPurchase(request: PurchaseRequest): Promise<PurchaseResult> {
    const { userId, saleId } = request;

    try {
      // Check if sale is active
      const saleStatus = await this.getSaleStatus(saleId);
      if (saleStatus.status !== "active") {
        return {
          success: false,
          message: "Sale is not currently active",
          reason: "sale_not_active",
        };
      }

      // Check if user exists
      const userExists = await this.userExists(userId);
      if (!userExists) {
        return {
          success: false,
          message: "User not found",
          reason: "user_not_found",
        };
      }

      // Check if user has already purchased
      const hasPurchased = await redisService.hasUserPurchased(userId, saleId);
      if (hasPurchased) {
        return {
          success: false,
          message: "You have already purchased an item in this sale",
          reason: "already_purchased",
        };
      }

      // Acquire distributed lock for the sale
      const saleLockKey = `sale:${saleId}`;
      const lockAcquired = await redisService.acquireLock(
        saleLockKey,
        this.SALE_LOCK_TTL
      );

      if (!lockAcquired) {
        return {
          success: false,
          message: "System is busy, please try again",
          reason: "error",
        };
      }

      try {
        // Check stock availability again (double-check pattern)
        const stockInfo = await this.getStockInfo(saleId);
        if (stockInfo.available_stock <= 0) {
          return {
            success: false,
            message: "Item is sold out",
            reason: "out_of_stock",
          };
        }

        // Use atomic operation to decrement stock
        const stockKey = `stock:${saleId}`;
        const newStock = await redisService.decrementWithLimit(stockKey, 0);

        if (newStock < 0) {
          return {
            success: false,
            message: "Item is sold out",
            reason: "out_of_stock",
          };
        }

        // Create purchase record
        const purchaseId = await this.createPurchase(userId, saleId);

        // Mark user as purchased in Redis
        await redisService.markUserPurchased(userId, saleId);

        return {
          success: true,
          message: "Purchase successful!",
          purchaseId,
        };
      } finally {
        // Always release the lock
        await redisService.releaseLock(saleLockKey);
      }
    } catch (error) {
      console.error("Error in purchase attempt:", error);
      return {
        success: false,
        message: "An error occurred during purchase",
        reason: "error",
      };
    }
  }

  async checkUserPurchase(userId: string, saleId: string): Promise<boolean> {
    try {
      // Check Redis cache first
      const hasPurchased = await redisService.hasUserPurchased(userId, saleId);
      if (hasPurchased) {
        return true;
      }

      // Fallback to database
      const query = `
        SELECT COUNT(*) as count 
        FROM purchases 
        WHERE user_id = $1 AND flash_sale_id = $2 AND status = 'completed'
      `;

      const result = await pool.query(query, [userId, saleId]);
      return parseInt(result.rows[0].count) > 0;
    } catch (error) {
      console.error("Error checking user purchase:", error);
      return false;
    }
  }

  private async updateSaleStatus(
    saleId: string,
    status: string
  ): Promise<void> {
    const query = `
      UPDATE flash_sales 
      SET status = $1, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $2
    `;
    await pool.query(query, [status, saleId]);
  }

  private async userExists(userId: string): Promise<boolean> {
    const query = "SELECT id FROM users WHERE id = $1";
    const result = await pool.query(query, [userId]);
    return result.rows.length > 0;
  }

  private async getStockInfo(
    saleId: string
  ): Promise<{ available_stock: number }> {
    const query = `
      SELECT p.available_stock 
      FROM flash_sales fs
      JOIN products p ON fs.product_id = p.id
      WHERE fs.id = $1
    `;
    const result = await pool.query(query, [saleId]);
    return result.rows[0];
  }

  private async createPurchase(
    userId: string,
    saleId: string
  ): Promise<string> {
    const purchaseId = uuidv4();

    const query = `
      INSERT INTO purchases (id, user_id, product_id, flash_sale_id, price)
      SELECT $1, $2, fs.product_id, $3, p.price
      FROM flash_sales fs
      JOIN products p ON fs.product_id = p.id
      WHERE fs.id = $3
      RETURNING id
    `;

    const result = await pool.query(query, [purchaseId, userId, saleId]);

    // Update product stock
    await pool.query(
      "UPDATE products SET available_stock = available_stock - 1 WHERE id = (SELECT product_id FROM flash_sales WHERE id = $1)",
      [saleId]
    );

    return result.rows[0].id;
  }

  async initializeStockCache(saleId: string): Promise<void> {
    try {
      const stockInfo = await this.getStockInfo(saleId);
      const stockKey = `stock:${saleId}`;
      const client = redisService.getClient();
      await client.set(stockKey, stockInfo.available_stock.toString());
    } catch (error) {
      console.error("Error initializing stock cache:", error);
    }
  }
}
