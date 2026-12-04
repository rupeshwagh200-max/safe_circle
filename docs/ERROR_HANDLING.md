# SafeCircle — Error Handling

## Standard Error Response Shape

All HTTP error responses follow this JSON structure:

```json
{
  "success": false,
  "message": "Human-readable error description",
  "code": "MACHINE_READABLE_CODE",
  "errors": []
}
```

`errors` is included on validation failures (`[{ field, message }]`) and omitted otherwise.

## Standard Error Codes & HTTP Statuses

| HTTP Status | `code` | Usage |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Invalid request body, query, params, or missing required audit rationale |
| `401` | `UNAUTHORIZED` | Missing, expired, or invalid JWT |
| `403` | `FORBIDDEN` | Insufficient RBAC role, suspended account, or non-participant session access |
| `404` | `NOT_FOUND` | Missing route or entity |
| `409` | `CONFLICT` | Concurrency limit reached, ended session write, duplicate feedback |
| `422` | `UNPROCESSABLE_ENTITY` | Domain rule violation (e.g., 18+ consent unchecked, training incomplete) |
| `429` | `RATE_LIMITED` | Too many auth attempts or API requests |
| `500` | `INTERNAL_ERROR` | Unhandled server error (stack trace hidden in production) |

## Implementation
- Domain errors throw `AppError(statusCode, code, message, errors?)` from `backend/src/utils/AppError.ts`.
- Async controllers wrap with `asyncHandler` or Express 5/try-catch forwarding to centralized `errorMiddleware`.
- Unknown routes return `404 NOT_FOUND` via `notFoundMiddleware`.
