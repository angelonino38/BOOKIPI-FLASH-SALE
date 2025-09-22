# Flash Sale System Architecture

## System Overview

The flash sale system is designed to handle high concurrent traffic while maintaining data integrity and preventing overselling. The architecture follows a microservices-inspired approach with clear separation of concerns.

## Architecture Diagram

![image](./image/Bookipi%20Flash%20Sale%20Architectural%20Diagram.png)

## Sale Management Scripts

The system includes several management scripts for operational control:

### Initialization & Data Management Scripts

```bash
# Populate the database schema and sample data
psql -h localhost -U flashsale -d flashsale -f database/init.sql

# Delete all data from all tables (use with caution)
node scripts/delete-all-data.js
```

### Activation Scripts

```bash
# Initialize Redis cache with stock data
node scripts/init-redis-cache.js

# Activate the next upcoming flash sale (starts now, ends in 2 hours)
node scripts/activate-sale.js
```

Operational note:

- These management scripts should be run from the `backend` directory (or with `node` executed from repository root but pointing at the backend scripts). They expect the backend environment variables (see `backend/env.example`) and a running Redis + PostgreSQL instance.

Redis Locking responsibilities

- Redis is used for distributed locking and stock tracking. All purchase attempts should acquire a short-lived lock for the specific sale (e.g. `sale:<saleId>`) before performing atomic stock operations.
- The `Sale Service` coordinates lock acquisition and the `Inventory Service` performs the actual atomic decrement. Release locks in a finally block to avoid deadlocks.
- In degraded mode (Redis unavailable), the system can fall back to database-only pessimistic or optimistic locking, but expect lower throughput and increased contention.

### Deactivation Scripts

```bash
# Deactivate flash sale and clean up
node scripts/deactivate-sale.js

# Clear Redis cache completely
node scripts/clear-redis-cache.js
```

## Key Components

### 1. Frontend (React)

- **Purpose**: User interface for the flash sale
- **Features**:
  - Real-time sale status display (items remaining, countdown, and purchase results update live)
  - User authentication/identification
  - Purchase attempt interface
  - Real-time feedback

### 2. API Gateway (Express.js)

- **Purpose**: Entry point for all API requests
- **Features**:
  - Request routing and validation
  - Rate limiting and throttling
  - Authentication middleware
  - Response formatting

### 3. Sale Service

- **Purpose**: Core business logic for flash sale operations
- **Features**:
  - Sale period validation
  - Purchase attempt coordination
  - Business rule enforcement

### 4. Inventory Service

- **Purpose**: Stock management and reservation
- **Features**:
  - Atomic stock decrement operations
  - Stock availability checks
  - Overselling prevention

### 5. User Service

- **Purpose**: User purchase tracking and validation
- **Features**:
  - One-item-per-user enforcement
  - Purchase history tracking
  - User state management

### 6. Redis Cache

- **Purpose**: High-performance distributed operations
- **Features**:
  - Distributed locking for race condition prevention
  - Session management
  - Real-time data caching (stock, user purchases)
  - Pub/Sub for real-time updates (if enabled)

### 7. PostgreSQL Database

- **Purpose**: Persistent data storage
- **Features**:
  - ACID compliance for data integrity
  - User purchase records
  - Sale configuration and logs
  - Audit trail
  - Sample data population for products and flash sales (see `database/init.sql`)

## Concurrency Control Strategy

### Distributed Locking with Redis

- **Problem**: Multiple users trying to purchase the last item simultaneously
- **Solution**: Redis-based distributed locks with atomic operations
- **Implementation**: Lua scripts for atomic check-and-set operations

```typescript
// Lua script for atomic stock decrement
const luaScript = `
  local current = tonumber(redis.call('GET', KEYS[1]))
  if current == nil then
    return -2 -- Key does not exist
  end
  if current > tonumber(ARGV[1]) then
    return redis.call('DECR', KEYS[1])
  end
  return current -- Cannot decrement below limit
`;
```

### Lock Acquisition Pattern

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

### Optimistic Locking in Database

- **Problem**: Race conditions in database updates
- **Solution**: Version-based optimistic locking
- **Implementation**: Row-level versioning with conflict detection

### Circuit Breaker Pattern

- **Problem**: System overload and cascading failures
- **Solution**: Automatic failure detection and recovery
- **Implementation**: Request throttling and graceful degradation

## Sale State Management

### Sale Lifecycle

1. **Upcoming**: Sale is scheduled but not yet active
2. **Active**: Sale is currently running and accepting purchases
3. **Ended**: Sale has completed or been manually terminated

### State Transitions

```
Upcoming → Active (automatic when start_time reached)
Active → Ended (automatic when end_time reached OR manual deactivation)
Ended → Upcoming (manual reactivation with new schedule)
```

### Stock Management Flow

1. **Initialization**: Stock loaded from database to Redis cache
2. **Purchase Attempt**: Atomic decrement in Redis
3. **Validation**: Double-check stock availability
4. **Commit**: Update database with purchase record
5. **Cleanup**: Release locks and update caches

## Scalability Considerations

### Horizontal Scaling

- Multiple API server instances behind load balancer
- Redis cluster for distributed caching
- Database read replicas for improved read performance

### Performance Optimizations

- Connection pooling for database connections
- Redis pipelining for batch operations
- CDN for static frontend assets
- Response compression and caching headers

## Fault Tolerance

### Graceful Degradation

- Fallback to database-only operations if Redis fails
- Circuit breakers for external service calls
- Health check endpoints for monitoring

### Data Consistency

- Eventual consistency with Redis
- Strong consistency with PostgreSQL
- Compensation patterns for failed operations

## Security Considerations

### Rate Limiting

- Per-user request throttling
- IP-based rate limiting
- Distributed rate limiting with Redis

### Input Validation

- Request payload validation
- SQL injection prevention
- XSS protection in frontend

## Monitoring and Observability

### Metrics Collection

- Request latency and throughput
- Error rates and types
- Cache hit/miss ratios
- Database connection pool status

### Logging

- Structured logging with correlation IDs
- Request/response logging
- Error tracking and alerting

## Trade-offs and Design Decisions

### Redis vs In-Memory Storage

- **Chosen**: Redis for distributed operations
- **Reason**: Supports distributed locking and clustering
- **Trade-off**: Additional infrastructure complexity

### Synchronous vs Asynchronous Processing

- **Chosen**: Synchronous for purchase attempts
- **Reason**: Immediate user feedback is critical
- **Trade-off**: Lower throughput but better UX

### Database vs Cache for Stock Management

- **Chosen**: Hybrid approach (Redis + PostgreSQL)
- **Reason**: Redis for fast operations, PostgreSQL for persistence
- **Trade-off**: Data synchronization complexity

## Operational Procedures

### Pre-Sale Setup

1. **Infrastructure**: Ensure Redis and PostgreSQL are running
2. **Database**: Run initialization script to create tables and sample data:

```bash
psql -h localhost -U flashsale -d flashsale -f database/init.sql
```

3. **(Optional) Data Reset**: To clear all data, run:

```bash
node scripts/delete-all-data.js
```

4. **Cache**: Initialize Redis with stock data using `init-redis-cache.js`
5. **Activation**: Activate the next upcoming sale using `activate-sale.js` (will set start time to now and end in 2 hours)

### During Sale Monitoring

- Monitor Redis memory usage and connection count
- Watch database connection pool status
- Track purchase success/failure rates
- Monitor API response times and error rates

### Post-Sale Cleanup

1. **Deactivation**: Run `deactivate-sale.js` to end the sale
2. **Data Export**: Export purchase records for analysis
3. **Cache Cleanup**: Clear Redis cache using `clear-redis-cache.js`
4. **Logging**: Archive logs for future analysis

## Script Reference

- `scripts/init-redis-cache.js`: Initializes Redis with stock for the current sale
- `scripts/activate-sale.js`: Activates the next upcoming sale (sets start/end time, status)
- `scripts/deactivate-sale.js`: Ends the current sale (sets status to ended)
- `scripts/clear-redis-cache.js`: Clears all sale-related Redis keys
- `scripts/delete-all-data.js`: Deletes all data from all tables (use with caution)

## Performance Metrics

### Key Performance Indicators (KPIs)

- **Throughput**: Purchases per second during peak load
- **Latency**: Average response time for purchase attempts
- **Success Rate**: Percentage of successful purchases
- **Error Rate**: Percentage of failed purchase attempts
- **Stock Accuracy**: Consistency between Redis cache and database

### Monitoring Tools

- **Application Logs**: Winston-based structured logging
- **Health Checks**: Automated service health monitoring
- **Metrics Collection**: Custom metrics for business logic
- **Alerting**: Automated alerts for system anomalies

This architecture ensures high availability, data integrity, and scalability while maintaining simplicity for the MVP implementation. The management scripts provide operational control for sale lifecycle management.
