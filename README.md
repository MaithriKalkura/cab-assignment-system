# 🚕 Cab Assignment System

A full-stack implementation of the assignment:

- React.js frontend
- Node.js + Express.js backend
- PostgreSQL for transactional driver/ride data
- MongoDB for activity/audit logs
- Redis for caching and rate limiting
- PostgreSQL row-level locking for concurrency safety

## 1. Run with Docker

Install Docker Desktop, then from this folder run:

```bash
docker compose up --build
```

Open:

- Frontend: http://localhost:3000
- Backend health: http://localhost:5000/api/health

## 2. How nearest-driver assignment works

Drivers are sorted by numeric `distance`.

The ride endpoint starts a PostgreSQL transaction and runs:

```sql
SELECT id, name, distance
FROM drivers
WHERE available = TRUE
ORDER BY distance ASC, id ASC
LIMIT 1
FOR UPDATE;
```

`FOR UPDATE` locks the selected driver row until the transaction commits.

Then the backend marks that driver unavailable and creates the ride in the same transaction.

Therefore, if two requests arrive at almost the same time:

1. Request A locks Driver X.
2. Request A marks Driver X unavailable and commits.
3. Request B cannot reuse Driver X as available.
4. Request B selects the next available driver, such as Driver Y.

This prevents double assignment.

## 3. Test the concurrency requirement

The frontend contains **Test 2 Simultaneous Requests**.

Make sure at least two drivers are available, then click it.

The two requests are sent using `Promise.all()`. The backend transaction and row locking determine the assignments.

## 4. Main API endpoints

### Get drivers

GET `/api/drivers`

### Register driver

POST `/api/drivers`

Example:

```json
{
  "name": "Driver A",
  "distance": 3
}
```

### Request ride

POST `/api/rides`

```json
{
  "userName": "Maithri"
}
```

### Change availability

PATCH `/api/drivers/:id/available`

```json
{
  "available": true
}
```

### Ride history

GET `/api/rides`

## 5. Default drivers

On first startup:

- Driver X — distance 2
- Driver Y — distance 5
- Driver Z — distance 8

After Driver X is assigned, the next request gets Driver Y.

## 6. Technology responsibilities

### PostgreSQL
Stores drivers and rides and handles the critical transaction.

### MongoDB
Stores activity logs such as driver registration and ride assignment.

### Redis
Used for:
- driver list caching
- ride-request rate limiting

## 7. Stop the system

```bash
docker compose down
```

To remove database volumes too:

```bash
docker compose down -v
```
