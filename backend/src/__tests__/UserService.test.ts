import { UserService } from "../services/UserService";
import { pool } from "../config/database";

// Mock database
jest.mock("../config/database");

const mockPool = pool as jest.Mocked<typeof pool>;

describe("UserService", () => {
  afterAll(async () => {
    jest.resetAllMocks();
    if (typeof pool.end === "function") {
      await pool.end();
    }
  });
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
    jest.clearAllMocks();

    // Patch for Jest/TS strict mode: cast mockPool.query to accept any
    (mockPool.query as any).mockResolvedValue =
      mockPool.query.mockResolvedValue;
    (mockPool.query as any).mockRejectedValue =
      mockPool.query.mockRejectedValue;
    (mockPool.query as any).mockResolvedValueOnce =
      mockPool.query.mockResolvedValueOnce;
    (mockPool.query as any).mockRejectedValueOnce =
      mockPool.query.mockRejectedValueOnce;
  });

  describe("createUser", () => {
    it("should successfully create a new user", async () => {
      const userData = {
        email: "test@example.com",
        username: "testuser",
      };

      // Accept any string for id (uuid)
      const mockUser = {
        id: expect.any(String),
        email: "test@example.com",
        username: "testuser",
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      };

      (mockPool.query as any).mockResolvedValueOnce({
        rows: [
          {
            id: "some-uuid",
            email: "test@example.com",
            username: "testuser",
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
        command: "INSERT",
      });

      const result = await userService.createUser(userData);

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO users"),
        [expect.any(String), "test@example.com", "testuser"]
      );
    });

    it("should throw error when email already exists", async () => {
      const userData = {
        email: "existing@example.com",
        username: "newuser",
      };

      const error = new Error("Duplicate key");
      (error as any).code = "23505";

      (mockPool.query as any).mockRejectedValueOnce(error);

      await expect(userService.createUser(userData)).rejects.toThrow(
        "User with this email or username already exists"
      );
    });

    it("should throw error when username already exists", async () => {
      const userData = {
        email: "new@example.com",
        username: "existinguser",
      };

      const error = new Error("Duplicate key");
      (error as any).code = "23505";

      (mockPool.query as any).mockRejectedValueOnce(error);

      await expect(userService.createUser(userData)).rejects.toThrow(
        "User with this email or username already exists"
      );
    });
  });

  describe("getUserById", () => {
    it("should return user when found", async () => {
      const mockUser = {
        id: "user-1",
        email: "test@example.com",
        username: "testuser",
        created_at: new Date(),
        updated_at: new Date(),
      };

      (mockPool.query as any).mockResolvedValueOnce({
        rows: [mockUser],
        rowCount: 1,
        command: "SELECT",
      });

      const result = await userService.getUserById("user-1");

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        "SELECT * FROM users WHERE id = $1",
        ["user-1"]
      );
    });

    it("should return null when user not found", async () => {
      (mockPool.query as any).mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "SELECT",
      });

      const result = await userService.getUserById("non-existent");

      expect(result).toBeNull();
    });
  });

  describe("getUserByEmail", () => {
    it("should return user when found by email", async () => {
      const mockUser = {
        id: "user-1",
        email: "test@example.com",
        username: "testuser",
        created_at: new Date(),
        updated_at: new Date(),
      };

      (mockPool.query as any).mockResolvedValueOnce({
        rows: [mockUser],
        rowCount: 1,
        command: "SELECT",
      });

      const result = await userService.getUserByEmail("test@example.com");

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        "SELECT * FROM users WHERE email = $1",
        ["test@example.com"]
      );
    });
  });

  describe("getUserByUsername", () => {
    it("should return user when found by username", async () => {
      const mockUser = {
        id: "user-1",
        email: "test@example.com",
        username: "testuser",
        created_at: new Date(),
        updated_at: new Date(),
      };

      (mockPool.query as any).mockResolvedValueOnce({
        rows: [mockUser],
        rowCount: 1,
        command: "SELECT",
      });

      const result = await userService.getUserByUsername("testuser");

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        "SELECT * FROM users WHERE username = $1",
        ["testuser"]
      );
    });
  });

  describe("getAllUsers", () => {
    it("should return all users", async () => {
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

      (mockPool.query as any).mockResolvedValueOnce({
        rows: mockUsers,
        rowCount: 2,
        command: "SELECT",
      });

      const result = await userService.getAllUsers();

      expect(result).toEqual(mockUsers);
      expect(result).toHaveLength(2);
    });
  });

  describe("updateUser", () => {
    it("should update user email", async () => {
      const mockUser = {
        id: "user-1",
        email: "updated@example.com",
        username: "testuser",
        created_at: new Date(),
        updated_at: new Date(),
      };

      (mockPool.query as any).mockResolvedValueOnce({
        rows: [mockUser],
        rowCount: 1,
        command: "UPDATE",
      });

      const result = await userService.updateUser("user-1", {
        email: "updated@example.com",
      });

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE users"),
        expect.arrayContaining(["updated@example.com", "user-1"])
      );
    });

    it("should return null when user not found for update", async () => {
      (mockPool.query as any).mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "UPDATE",
      });

      const result = await userService.updateUser("non-existent", {
        email: "new@example.com",
      });

      expect(result).toBeNull();
    });
  });

  describe("deleteUser", () => {
    it("should delete user successfully", async () => {
      (mockPool.query as any).mockResolvedValueOnce({
        rows: [],
        rowCount: 1,
        command: "DELETE",
      });

      const result = await userService.deleteUser("user-1");

      expect(result).toBe(true);
      expect(mockPool.query).toHaveBeenCalledWith(
        "DELETE FROM users WHERE id = $1",
        ["user-1"]
      );
    });

    it("should return false when user not found for deletion", async () => {
      (mockPool.query as any).mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "DELETE",
      });

      const result = await userService.deleteUser("non-existent");

      expect(result).toBe(false);
    });
  });

  describe("userExists", () => {
    it("should return true when user exists", async () => {
      (mockPool.query as any).mockResolvedValueOnce({
        rows: [{ id: "user-1" }],
        rowCount: 1,
        command: "SELECT",
      });

      const result = await userService.userExists("user-1");

      expect(result).toBe(true);
    });

    it("should return false when user does not exist", async () => {
      (mockPool.query as any).mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: "SELECT",
      });

      const result = await userService.userExists("non-existent");

      expect(result).toBe(false);
    });
  });
});
