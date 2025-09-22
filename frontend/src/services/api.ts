import axios, { AxiosInstance, AxiosResponse } from "axios";
import {
  ApiResponse,
  SaleStatus,
  PurchaseResult,
  CreateUserRequest,
  User,
  PurchaseRequest,
} from "../types";

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: "/api",
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        console.log(
          `Making ${config.method?.toUpperCase()} request to ${config.url}`
        );
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        console.error("API Error:", error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  async getSaleStatus(saleId?: string): Promise<SaleStatus> {
    const url = saleId ? `/sale/status/${saleId}` : "/sale/status";
    const response: AxiosResponse<ApiResponse<SaleStatus>> = await this.api.get(
      url
    );
    return response.data.data!;
  }

  async attemptPurchase(
    purchaseRequest: PurchaseRequest
  ): Promise<PurchaseResult> {
    const response: AxiosResponse<ApiResponse<PurchaseResult>> =
      await this.api.post("/sale/purchase", purchaseRequest);
    return response.data.data!;
  }

  async checkUserPurchase(
    userId: string,
    saleId: string
  ): Promise<{ hasPurchased: boolean }> {
    const response: AxiosResponse<ApiResponse<{ hasPurchased: boolean }>> =
      await this.api.get(`/sale/${saleId}/purchase/${userId}`);
    return response.data.data!;
  }

  async createUser(userData: CreateUserRequest): Promise<User> {
    const response: AxiosResponse<ApiResponse<User>> = await this.api.post(
      "/users",
      userData
    );
    return response.data.data!;
  }

  async getUserById(userId: string): Promise<User> {
    const response: AxiosResponse<ApiResponse<User>> = await this.api.get(
      `/users/${userId}`
    );
    return response.data.data!;
  }

  async getUserByEmail(email: string): Promise<User> {
    const response: AxiosResponse<ApiResponse<User>> = await this.api.get(
      `/users/email/${email}`
    );
    return response.data.data!;
  }

  async initializeSale(saleId: string): Promise<void> {
    await this.api.post(`/sale/${saleId}/initialize`);
  }

  async getHealth(): Promise<{
    success: boolean;
    message: string;
    timestamp: string;
  }> {
    const response: AxiosResponse<{
      success: boolean;
      message: string;
      timestamp: string;
    }> = await this.api.get("/health");
    return response.data;
  }
}

export const apiService = new ApiService();




