# Flash Sale System

A high-performance flash sale system built with Node.js, Express, React, Redis, and PostgreSQL. This system is designed to handle thousands of concurrent users attempting to purchase limited-edition items while maintaining data integrity and preventing overselling.

## 🚀 Features

- **High Concurrency Support**: Handles thousands of concurrent purchase attempts
- **Distributed Locking**: Redis-based locks prevent race conditions and overselling
- **Real-time Updates**: Live countdown timers and sale status updates
- **User Management**: Complete user registration and authentication system
- **Comprehensive Testing**: Unit, integration, and stress tests included
- **Modern UI**: Beautiful React frontend with Tailwind CSS
- **Rate Limiting**: Protection against abuse and DDoS attacks
- **Error Handling**: Robust error handling and graceful degradation

## 🏗️ System Architecture

The system follows a microservices-inspired architecture with clear separation of concerns:

![image](./image/Bookipi%20Flash%20Sale%20Architectural%20Diagram.png)

### Key Components

1. **Frontend (React)**: Modern UI with real-time updates and responsive design
2. **API Gateway (Express.js)**: RESTful API with rate limiting and validation
3. **Sale Service**: Core business logic for flash sale operations
4. **Inventory Service**: Stock management with atomic operations
5. **User Service**: User management and purchase tracking
6. **Redis Cache**: Distributed locking and session management
7. **PostgreSQL**: Persistent data storage with ACID compliance

## 🛠️ Technology Stack

### Backend

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **TypeScript** - Type-safe JavaScript
- **PostgreSQL** - Primary database
- **Redis** - Distributed cache and locking
- **Jest** - Testing framework
- **Winston** - Logging

### Frontend

- **React 18** - UI library
- **TypeScript** - Type-safe JavaScript
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Query** - Data fetching
- **Vitest** - Testing framework

### Infrastructure

- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration

## 📋 Prerequisites

Before running the application, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Docker** and **Docker Compose**
- **Git**

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd bookipi-flash-sale
```

### 2. Start Infrastructure Services

```bash
# Start Redis and PostgreSQL using Docker Compose
docker-compose up -d
```

### 3. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 4. Environment Setup

```bash
# Copy environment template
cp backend/env.example backend/.env

# Edit the environment file with your settings
nano backend/.env
```

### 5. Initialize the Database with Sample Data

```bash
# From the backend directory, initialize the database schema and sample data
cd backend
psql -h localhost -U flashsale -d flashsale -f database/init.sql
```

### 6. (Optional) Delete All Data

```bash
# Use with caution! This will delete all data from all tables
node scripts/delete-all-data.js
```

### 7. Start the Application

```bash
# Start both backend and frontend in development mode
npm run dev
```

The application will be available at:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Documentation**: http://localhost:3001/api

### 8. Activate Flash Sale

```bash
# Initialize Redis cache and activate the next upcoming sale
cd backend
node scripts/init-redis-cache.js
node scripts/activate-sale.js
```

## 🎮 Sale Management

### Activate Flash Sale

```bash
cd backend
node scripts/activate-sale.js
```

This script will:

- Set the next upcoming sale's start time to now
- Set the end time to 2 hours from now
- Update the sale status to "active"

### Deactivate Flash Sale

```bash
cd backend
node scripts/deactivate-sale.js
```

This script will:

- Set the sale status to "ended"
- Clean up Redis cache
- Preserve all purchase records in the database

### Initialize Redis Cache

```bash
cd backend
node scripts/init-redis-cache.js
```

This script will:

- Set up stock tracking in Redis
- Initialize with 100 available items
- Clear any existing purchase tracking data

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the `backend` directory with the following variables:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=flashsale
DB_USER=flashsale
DB_PASSWORD=flashsale123
DB_SSL=false

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=flashsale123
REDIS_DB=0

# Flash Sale Configuration
FLASH_SALE_START_TIME=2024-01-01T10:00:00Z
FLASH_SALE_END_TIME=2024-01-01T12:00:00Z
FLASH_SALE_MAX_ITEMS_PER_USER=1

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log
```

## 🧪 Testing

### Run All Tests

```bash
# Run backend tests
npm run test:backend

# Run frontend tests
npm run test:frontend

# Run all tests
npm test
```

### Delete All Data (for testing or reset)

```bash
# Use with caution! This will delete all data from all tables
cd backend
node scripts/delete-all-data.js
```

### Run Stress Tests

```bash
# Run stress tests (requires services to be running)
npm run test:stress
```

### Test Coverage

```bash
# Backend coverage
cd backend && npm run test:coverage

# Frontend coverage
cd frontend && npm run test:coverage
```

Notes and troubleshooting (frontend)

- The frontend test runner uses Vitest. To run coverage for the frontend use the script above from the project root or run it directly from the `frontend` folder.
- If you run into errors like `ReferenceError: jest is not defined` or mocking issues, the tests were likely written for Jest and need to use Vitest's `vi` APIs. Update `jest.*` calls to `vi.*` or add compatibility shims.
- Common commands:

```bash
# Run frontend tests (watch)
cd frontend && npm run test:frontend

# Run a single test file (vitest)
cd frontend && npx vitest run path/to/file.test.tsx
```

Environment and CI notes

- Ensure Node.js v18+ is used when generating coverage for the frontend (some instrumentation requires modern Node versions).
- In CI, install devDependencies and run `cd frontend && npm run test:coverage`. If coverage collection fails, try running Vitest directly with `--coverage` and the `@vitest/coverage-v8` reporter if configured.

## 📊 API Endpoints

### Sale Management

| Method | Endpoint                             | Description                | Request Body       |
| ------ | ------------------------------------ | -------------------------- | ------------------ |
| GET    | `/api/sale/status`                   | Get current sale status    | None               |
| GET    | `/api/sale/status/:saleId`           | Get specific sale status   | None               |
| POST   | `/api/sale/purchase`                 | Attempt a purchase         | `{userId, saleId}` |
| GET    | `/api/sale/:saleId/purchase/:userId` | Check user purchase status | None               |
| POST   | `/api/sale/:saleId/initialize`       | Initialize sale stock      | None               |

**Note:** The system uses real-time updates for sale status and items remaining. The frontend will automatically reflect changes as purchases are made.

**Example Purchase Request:**

```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "saleId": "550e8400-e29b-41d4-a716-446655440001"
}
```

**Example Sale Status Response:**

```json
{
  "status": "active",
  "timeRemaining": 7200000,
  "itemsRemaining": 50,
  "startTime": "2024-01-01T10:00:00Z",
  "endTime": "2024-01-01T12:00:00Z"
}
```

### User Management

| Method | Endpoint                  | Description       | Request Body          |
| ------ | ------------------------- | ----------------- | --------------------- |
| POST   | `/api/users`              | Create a new user | `{email, username}`   |
| GET    | `/api/users`              | Get all users     | None                  |
| GET    | `/api/users/:userId`      | Get user by ID    | None                  |
| GET    | `/api/users/email/:email` | Get user by email | None                  |
| PUT    | `/api/users/:userId`      | Update user       | `{email?, username?}` |
| DELETE | `/api/users/:userId`      | Delete user       | None                  |

**Example User Creation Request:**

```json
{
  "email": "user@example.com",
  "username": "testuser"
}
```

### Health Check

| Method | Endpoint      | Description          |
| ------ | ------------- | -------------------- |
| GET    | `/api/health` | System health status |

**Example Health Response:**

```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T10:00:00Z",
  "services": {
    "database": true,
    "redis": "PONG"
  }
}
```

## 🔒 Concurrency Control

The system implements multiple layers of concurrency control:

### 1. Distributed Locking with Redis

```typescript
// Acquire lock for sale operation
const lockAcquired = await redisService.acquireLock(`sale:${saleId}`, 10000);

if (lockAcquired) {
  try {
    // Perform atomic operations
    const newStock = await redisService.decrementWithLimit(stockKey, 0);
    // ... purchase logic
  } finally {
    await redisService.releaseLock(`sale:${saleId}`);
  }
}
```

### 2. Atomic Stock Operations

```typescript
// Lua script for atomic stock decrement
const luaScript = `
  local current = redis.call('GET', KEYS[1])
  if current == false then return -1 end
  local val = tonumber(current)
  if val <= tonumber(ARGV[1]) then return -2 end
  return redis.call('DECR', KEYS[1])
`;
```

### 3. Database Optimistic Locking

```sql
-- Update with version checking
UPDATE products
SET available_stock = available_stock - 1, version = version + 1
WHERE id = $1 AND version = $2;
```

## 📈 Performance Optimizations

### Backend Optimizations

- **Connection Pooling**: Database connection pooling with pg
- **Redis Pipelining**: Batch Redis operations for better performance
- **Compression**: Response compression with gzip
- **Rate Limiting**: Prevent abuse and ensure fair access
- **Caching**: Redis caching for frequently accessed data

### Script Reference

- `scripts/init-redis-cache.js`: Initializes Redis with stock for the current sale
- `scripts/activate-sale.js`: Activates the next upcoming sale (sets start/end time, status)
- `scripts/deactivate-sale.js`: Ends the current sale (sets status to ended)
- `scripts/clear-redis-cache.js`: Clears all sale-related Redis keys
- `scripts/delete-all-data.js`: Deletes all data from all tables (use with caution)

### Frontend Optimizations

- **Code Splitting**: Lazy loading of components
- **Memoization**: React.memo and useMemo for performance
- **Debouncing**: Input debouncing for better UX
- **Virtual Scrolling**: For large lists (if needed)

## 🚨 Error Handling

The system implements comprehensive error handling:

### Backend Error Handling

```typescript
export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { statusCode = 500, message } = error;

  console.error("Error:", {
    message,
    statusCode,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });

  const response: ApiResponse = {
    success: false,
    error: statusCode === 500 ? "Internal server error" : message,
  };

  res.status(statusCode).json(response);
};
```

### Frontend Error Handling

```typescript
const { data, error, isLoading } = useQuery({
  queryKey: ["saleStatus"],
  queryFn: () => apiService.getSaleStatus(),
  retry: 3,
  retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
});
```

## 🔐 Security Features

- **Input Validation**: Joi schema validation for all inputs
- **Rate Limiting**: Per-user and per-IP rate limiting
- **CORS Configuration**: Proper CORS setup for cross-origin requests
- **Helmet**: Security headers with Helmet.js
- **SQL Injection Prevention**: Parameterized queries
- **XSS Protection**: Input sanitization and CSP headers

## 📊 Monitoring and Observability

### Logging

```typescript
import winston from "winston";

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
    new winston.transports.Console(),
  ],
});
```

### Health Checks

```typescript
app.get("/api/health", async (req, res) => {
  const health = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    services: {
      database: await testConnection(),
      redis: await redisService.getClient().ping(),
    },
  };

  res.json(health);
});
```

## 🚀 Deployment

### Docker Deployment

```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production Considerations

1. **Environment Variables**: Set production environment variables
2. **SSL/TLS**: Configure HTTPS with proper certificates
3. **Load Balancer**: Use nginx or HAProxy for load balancing
4. **Monitoring**: Implement APM tools (New Relic, DataDog)
5. **Logging**: Centralized logging with ELK stack
6. **Backup**: Regular database backups
7. **Scaling**: Horizontal scaling with multiple instances

## 📝 Development Guidelines

### Code Style

- **TypeScript**: Strict mode enabled
- **ESLint**: Code linting with Airbnb config
- **Prettier**: Code formatting
- **Conventional Commits**: Standardized commit messages

### Git Workflow

```bash
# Feature branch
git checkout -b feature/new-feature

# Commit with conventional format
git commit -m "feat: add new flash sale feature"

# Push and create PR
git push origin feature/new-feature
```

### Testing Strategy

1. **Unit Tests**: Test individual functions and components
2. **Integration Tests**: Test API endpoints and database interactions
3. **Stress Tests**: Test system under high load
4. **E2E Tests**: Test complete user workflows

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

**high-performance flash sales**
