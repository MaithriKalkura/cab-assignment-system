# Testing Guide

## Test 1: Nearest driver

Initial drivers:

| Driver | Distance |
|---|---:|
| Driver X | 2 |
| Driver Y | 5 |
| Driver Z | 8 |

Request a ride for User A.

Expected: Driver X.

Request another ride for User B.

Expected: Driver Y.

## Test 2: Concurrent requests

1. Mark all drivers available.
2. Click "Test 2 Simultaneous Requests".
3. Two requests are sent at nearly the same time.
4. Verify that the same driver is not assigned twice.

Expected result:

- one request receives Driver X
- the other receives Driver Y

The exact order of the two users can vary because the requests race, but a driver must never be assigned to both.

## Test 3: No driver

Mark every driver busy.

Request a ride.

Expected HTTP status: 409.

Response:

```json
{
  "error": "No drivers are currently available"
}
```
