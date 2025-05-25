# API Documentation

Base URL: https://w1hzx27wql.execute-api.us-east-1.amazonaws.com

## Overview
This API provides endpoints to:
- Generate new pages from prompts
- List past generations (per user)
- Poll status of a particular generation
- Fetch user info
- Health check

Authentication is generally expected for generation and user endpoints (uses JWT, e.g., Authorization header).

---
## Endpoints

### 1. POST `/createPage`
Create a new page generation job. Requires authentication.

**Request Body:**
```
{
  "prompt": "Describe a cozy mountain cabin.",
  // optional
  "existing": "(optional) existing text to refer back to."
}
```

**Response:**
- `201 Created`: `{ "slug": "a1b2c3d4" }`
- `400`, `401`, `500` for errors

---
### 2. GET `/listGenerations?limit=10&lastEvaluatedKey=...`
Get recent generations for the authenticated user.
- `limit` (optional, default 10): Number of items to list
- `lastEvaluatedKey` (optional): For pagination; pass as returned in previous `nextToken`

**Response:**
```
{
  "generations": [
    {
      "userId": "abc123",
      "createdAt#slug": "2024-04-12T...#slug8",
      "slug": "slug8",
      "prompt": "...",
      "status": "pending|done|failed",
      "s3Path": "slug8/"
      /* possibly more fields */
    },
    ...
  ],
  // present if more results exist:
  "nextToken": "{...}"
}
```

- `401` if unauthorized

---
### 3. GET `/checkStatus?slug=slug8`
Poll the status of a generated page by slug. Does not require authentication.

**Query:**
- `slug` (required)

**Response:**
```
{
  "status": "pending|done|failed"
}
```
- `404` or `{ "status": "unknown", "error": "..." }` if not found

---
### 4. GET `/me`
Get info about the current authenticated user (via JWT).

**Response:**
```
{
  "sub": "...",          // Cognito user ID
  "email": "...",
  "name": "...",
  "cognito:username": "...",
  "given_name": "...",
  "family_name": "..."
}
```
- `401` if unauthorized

---
### 5. GET `/health`
Health check (unauthenticated).

**Response:**
- `200 OK`, body: `OK`

---
### Error responses
Errors are returned as JSON:
```
{ "error": "..." }
```
With appropriate HTTP status codes (400, 401, 404, 413, 500, etc).

---

# Notes:

- `apiClient.ts` defineds the functionality above.
- `auth.ts` contains utilities for user authentication.
