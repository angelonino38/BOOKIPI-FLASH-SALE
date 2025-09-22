import { Request, Response } from "express";
import { UserService } from "../services/UserService";
import { ApiResponse, CreateUserRequest, User } from "../types";

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  createUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const userData: CreateUserRequest = req.body;

      // Validate request
      if (!userData.email || !userData.username) {
        const response: ApiResponse = {
          success: false,
          error: "Missing required fields: email and username",
        };
        res.status(400).json(response);
        return;
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(userData.email)) {
        const response: ApiResponse = {
          success: false,
          error: "Invalid email format",
        };
        res.status(400).json(response);
        return;
      }

      const user: User = await this.userService.createUser(userData);

      const response: ApiResponse<User> = {
        success: true,
        data: user,
        message: "User created successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      console.error("Error creating user:", error);
      const response: ApiResponse = {
        success: false,
        error: error instanceof Error ? error.message : "Failed to create user",
      };
      res.status(500).json(response);
    }
  };

  getUserById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;

      const user = await this.userService.getUserById(userId);

      if (!user) {
        const response: ApiResponse = {
          success: false,
          error: "User not found",
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<User> = {
        success: true,
        data: user,
      };

      res.json(response);
    } catch (error) {
      console.error("Error getting user by ID:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to get user",
      };
      res.status(500).json(response);
    }
  };

  getUserByEmail = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email } = req.params;

      const user = await this.userService.getUserByEmail(email);

      if (!user) {
        const response: ApiResponse = {
          success: false,
          error: "User not found",
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<User> = {
        success: true,
        data: user,
      };

      res.json(response);
    } catch (error) {
      console.error("Error getting user by email:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to get user",
      };
      res.status(500).json(response);
    }
  };

  getAllUsers = async (req: Request, res: Response): Promise<void> => {
    try {
      const users = await this.userService.getAllUsers();

      const response: ApiResponse<User[]> = {
        success: true,
        data: users,
      };

      res.json(response);
    } catch (error) {
      console.error("Error getting all users:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to get users",
      };
      res.status(500).json(response);
    }
  };

  updateUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const updates = req.body;

      const user = await this.userService.updateUser(userId, updates);

      if (!user) {
        const response: ApiResponse = {
          success: false,
          error: "User not found",
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse<User> = {
        success: true,
        data: user,
        message: "User updated successfully",
      };

      res.json(response);
    } catch (error) {
      console.error("Error updating user:", error);
      const response: ApiResponse = {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update user",
      };
      res.status(500).json(response);
    }
  };

  deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;

      const deleted = await this.userService.deleteUser(userId);

      if (!deleted) {
        const response: ApiResponse = {
          success: false,
          error: "User not found",
        };
        res.status(404).json(response);
        return;
      }

      const response: ApiResponse = {
        success: true,
        message: "User deleted successfully",
      };

      res.status(200).json(response);
    } catch (error) {
      console.error("Error deleting user:", error);
      const response: ApiResponse = {
        success: false,
        error: "Failed to delete user",
      };
      res.status(500).json(response);
    }
  };
}
