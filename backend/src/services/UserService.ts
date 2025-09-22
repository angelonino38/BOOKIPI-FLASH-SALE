import { pool } from "../config/database";
import { User, CreateUserRequest } from "../types";
import { v4 as uuidv4 } from "uuid";

export class UserService {
  async createUser(userData: CreateUserRequest): Promise<User> {
    const { email, username } = userData;
    const userId = uuidv4();

    const query = `
      INSERT INTO users (id, email, username)
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    try {
      const result = await pool.query(query, [userId, email, username]);
      return this.mapRowToUser(result.rows[0]);
    } catch (error: any) {
      if (error.code === "23505") {
        // Unique constraint violation
        throw new Error("User with this email or username already exists");
      }
      throw new Error("Failed to create user");
    }
  }

  async getUserById(userId: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE id = $1";

    try {
      const result = await pool.query(query, [userId]);
      if (result.rows.length === 0) {
        return null;
      }
      return this.mapRowToUser(result.rows[0]);
    } catch (error) {
      console.error("Error getting user by ID:", error);
      throw new Error("Failed to get user");
    }
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE email = $1";

    try {
      const result = await pool.query(query, [email]);
      if (result.rows.length === 0) {
        return null;
      }
      return this.mapRowToUser(result.rows[0]);
    } catch (error) {
      console.error("Error getting user by email:", error);
      throw new Error("Failed to get user");
    }
  }

  async getUserByUsername(username: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE username = $1";

    try {
      const result = await pool.query(query, [username]);
      if (result.rows.length === 0) {
        return null;
      }
      return this.mapRowToUser(result.rows[0]);
    } catch (error) {
      console.error("Error getting user by username:", error);
      throw new Error("Failed to get user");
    }
  }

  async getAllUsers(): Promise<User[]> {
    const query = "SELECT * FROM users ORDER BY created_at DESC";

    try {
      const result = await pool.query(query);
      return result.rows.map((row) => this.mapRowToUser(row));
    } catch (error) {
      console.error("Error getting all users:", error);
      throw new Error("Failed to get users");
    }
  }

  async updateUser(
    userId: string,
    updates: Partial<CreateUserRequest>
  ): Promise<User | null> {
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (updates.email) {
      fields.push(`email = $${paramCount++}`);
      values.push(updates.email);
    }

    if (updates.username) {
      fields.push(`username = $${paramCount++}`);
      values.push(updates.username);
    }

    if (fields.length === 0) {
      return this.getUserById(userId);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(userId);

    const query = `
      UPDATE users 
      SET ${fields.join(", ")}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    try {
      const result = await pool.query(query, values);
      if (result.rows.length === 0) {
        return null;
      }
      return this.mapRowToUser(result.rows[0]);
    } catch (error: any) {
      if (error.code === "23505") {
        // Unique constraint violation
        throw new Error("User with this email or username already exists");
      }
      throw new Error("Failed to update user");
    }
  }

  async deleteUser(userId: string): Promise<boolean> {
    const query = "DELETE FROM users WHERE id = $1";

    try {
      const result = await pool.query(query, [userId]);
      return result.rowCount ? result.rowCount > 0 : false;
    } catch (error) {
      console.error("Error deleting user:", error);
      throw new Error("Failed to delete user");
    }
  }

  async userExists(userId: string): Promise<boolean> {
    const query = "SELECT id FROM users WHERE id = $1";

    try {
      const result = await pool.query(query, [userId]);
      return result.rows.length > 0;
    } catch (error) {
      console.error("Error checking user existence:", error);
      return false;
    }
  }

  private mapRowToUser(row: any): User {
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}
