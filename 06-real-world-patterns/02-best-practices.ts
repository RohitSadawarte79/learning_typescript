// ============================================================
//  LESSON 6.2 — Best Practices for Building Applications
// ============================================================
//
//  This lesson covers the patterns, conventions, and practices
//  that separate amateur TypeScript from production-grade code.
//  These are the things you learn from years of experience —
//  or from reading this lesson.
// ============================================================


// ===========================
// 1. STRICT MODE — Always, No Exceptions
// ===========================

// Your tsconfig.json should ALWAYS have "strict": true.
// This enables:
//   strictNullChecks      — null is NOT assignable to string
//   strictFunctionTypes   — function params are checked strictly
//   strictBindCallApply   — bind/call/apply are type-checked
//   noImplicitAny         — you must type things that can't be inferred
//   noImplicitThis        — 'this' must be typed
//   alwaysStrict          — emits "use strict" in JS output
//   strictPropertyInitialization — class properties must be initialized

// Also add:
//   "noUncheckedIndexedAccess": true  — arr[0] is T | undefined
//   "noImplicitReturns": true         — every code path must return
//   "exactOptionalPropertyTypes": true — distinguishes missing from undefined


// ===========================
// 2. PREFER IMMUTABILITY
// ===========================

// Use 'const' by default. Use 'let' only when you MUST reassign.
// NEVER use 'var'.

// ❌ Bad:
// var name = "Rohit";
// let items = [1, 2, 3];  // Never reassigned, should be const

// ✅ Good:
const name2 = "Rohit";
const items = [1, 2, 3];  // const doesn't prevent mutation, but signals intent

// Use readonly for objects and arrays that shouldn't change:
interface AppConfig {
  readonly apiUrl: string;
  readonly maxRetries: number;
  readonly features: readonly string[];
}

// Use 'as const' for literal types:
const HTTP_METHODS = ["GET", "POST", "PUT", "DELETE"] as const;
type HttpMethod = (typeof HTTP_METHODS)[number];
// HttpMethod = "GET" | "POST" | "PUT" | "DELETE"

// Without 'as const', HTTP_METHODS would be string[] — useless for type safety.


// ===========================
// 3. AVOID ENUMS — Use Union Types
// ===========================

// ❌ Enums have runtime overhead and edge cases:
// enum Status { Active, Inactive, Pending }

// ✅ Prefer string literal unions:
type Status = "active" | "inactive" | "pending";

// ✅ If you need a lookup object, use 'as const':
const STATUS = {
  Active: "active",
  Inactive: "inactive",
  Pending: "pending",
} as const;

type StatusValue = (typeof STATUS)[keyof typeof STATUS];
// "active" | "inactive" | "pending"


// ===========================
// 4. USE DISCRIMINATED UNIONS FOR STATE
// ===========================

// ❌ Bad: A single object with nullable fields
// interface RequestState {
//   loading: boolean;
//   data: Data | null;
//   error: Error | null;
// }
// Problem: loading=false, data=null, error=null — what state is this?

// ✅ Good: Discriminated union — each state is explicit
type RequestState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: Error };

function renderState<T>(state: RequestState<T>): string {
  switch (state.status) {
    case "idle":
      return "Ready";
    case "loading":
      return "Loading...";
    case "success":
      return `Data: ${JSON.stringify(state.data)}`;
    case "error":
      return `Error: ${state.error.message}`;
  }
}


// ===========================
// 5. VALIDATE AT THE BOUNDARY, TRUST INTERNALLY
// ===========================

// "Boundary" = where data enters your system:
//   - API endpoints (request body, query params)
//   - File reads
//   - User input
//   - Environment variables
//   - Third-party API responses

// At the boundary: VALIDATE and PARSE into typed structures.
// Inside your system: TRUST the types — no redundant checks.

// Boundary validation function:
function parseUserInput(raw: unknown): { name: string; email: string; age: number } {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("Input must be an object");
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj["name"] !== "string" || obj["name"].length === 0) {
    throw new Error("name must be a non-empty string");
  }
  if (typeof obj["email"] !== "string" || !obj["email"].includes("@")) {
    throw new Error("email must be a valid email");
  }
  if (typeof obj["age"] !== "number" || obj["age"] < 0 || obj["age"] > 150) {
    throw new Error("age must be a number between 0 and 150");
  }

  // After validation, we can safely cast:
  return {
    name: obj["name"] as string,
    email: obj["email"] as string,
    age: obj["age"] as number,
  };
}

// Internal function — no validation needed, types are trusted:
function processUser(user: { name: string; email: string; age: number }): void {
  // No need to check types here — TypeScript guarantees them
  console.log(`Processing ${user.name} (${user.age})`);
}

// In production, use a validation library like Zod:
// const UserSchema = z.object({
//   name: z.string().min(1),
//   email: z.string().email(),
//   age: z.number().int().min(0).max(150),
// });
// type User = z.infer<typeof UserSchema>;  // Types generated from schema!


// ===========================
// 6. USE TYPE INFERENCE WISELY
// ===========================

// ❌ Over-annotating (redundant types):
// const name: string = "Rohit";
// const numbers: number[] = [1, 2, 3];
// const getUser: (id: string) => User = (id) => ({ ... });

// ✅ Let TypeScript infer when it's obvious:
const userName = "Rohit";           // TypeScript knows: string
const numbers = [1, 2, 3];        // TypeScript knows: number[]

// ✅ DO annotate function signatures:
function getUserById(id: string): User | null {
  // Implementation
  return null;
}

// ✅ DO annotate when inference would be too broad:
const config = {
  retries: 3 as const,     // Without 'as const': number. With: 3 (literal)
  timeout: 5000 as const,  // Without 'as const': number. With: 5000 (literal)
};

interface User {
  id: string;
  name: string;
  email: string;
}


// ===========================
// 7. EXHAUSTIVE PATTERN MATCHING
// ===========================

// ALWAYS use the 'never' exhaustive check in switch statements.
// If someone adds a new case and forgets to handle it, the compiler catches it.

function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${JSON.stringify(value)}`);
}

type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "rectangle"; width: number; height: number }
  | { kind: "triangle"; base: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "rectangle":
      return shape.width * shape.height;
    case "triangle":
      return 0.5 * shape.base * shape.height;
    default:
      return assertNever(shape);
  }
}

// If you add { kind: "polygon"; sides: number; sideLength: number }
// to the Shape union, TypeScript will error on the assertNever line
// until you add a case for "polygon". This prevents bugs.


// ===========================
// 8. AVOID 'any' — Use These Instead
// ===========================

// 'unknown' — when you don't know the type (must narrow before use)
function processData(data: unknown): void {
  if (typeof data === "string") {
    console.log(data.toUpperCase());
  } else if (Array.isArray(data)) {
    console.log("Array length:", data.length);
  }
}

// 'Record<string, unknown>' — for objects with unknown structure
function logObject(obj: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(obj)) {
    console.log(`${key}: ${JSON.stringify(value)}`);
  }
}

// Generic <T> — when the caller determines the type
function wrapInArray<T>(value: T): T[] {
  return [value];
}

// The ONLY acceptable uses of 'any':
// 1. Migrating JavaScript to TypeScript (temporary)
// 2. Type definitions for truly dynamic libraries
// 3. Performance-critical code where type checking is too slow (very rare)


// ===========================
// 9. NAMING CONVENTIONS
// ===========================

// Types/Interfaces: PascalCase
interface UserProfile { name: string }
type ApiResponse<T> = { data: T };

// Variables/Functions: camelCase
const maxRetries = 3;
function fetchUserData(): void {}

// Constants: UPPER_SNAKE_CASE or camelCase (team preference)
const MAX_RETRIES = 3;
const API_BASE_URL = "https://api.example.com";

// Type parameters: Single uppercase letter OR descriptive PascalCase
// <T>, <K, V>, <TData>, <TError>

// Private fields: Leading underscore is OPTIONAL in TypeScript
// With 'private' keyword, underscore is not needed.

// File names: kebab-case
// user-profile.ts, api-client.ts, error-handler.ts

// ❌ Don't prefix interfaces with 'I':
// interface IUser { }  // C# convention, not TypeScript
// ✅ Just use the name:
// interface User { }


// ===========================
// 10. PROJECT STRUCTURE (Real-World Layout)
// ===========================

// A well-organized TypeScript project:
//
// my-app/
// ├── src/
// │   ├── index.ts              ← Entry point
// │   ├── config/               ← Configuration
// │   │   ├── index.ts
// │   │   └── environment.ts
// │   ├── types/                ← Shared type definitions
// │   │   ├── index.ts          ← Barrel file
// │   │   ├── user.ts
// │   │   └── api.ts
// │   ├── models/               ← Domain models
// │   │   ├── user.model.ts
// │   │   └── product.model.ts
// │   ├── services/             ← Business logic
// │   │   ├── auth.service.ts
// │   │   └── user.service.ts
// │   ├── repositories/         ← Data access
// │   │   ├── user.repository.ts
// │   │   └── product.repository.ts
// │   ├── middleware/            ← Request middleware
// │   │   ├── auth.middleware.ts
// │   │   └── validation.middleware.ts
// │   ├── utils/                ← Utility functions
// │   │   ├── errors.ts
// │   │   └── validation.ts
// │   └── routes/               ← API routes
// │       ├── user.routes.ts
// │       └── product.routes.ts
// ├── tests/                    ← Tests mirror src/ structure
// │   ├── services/
// │   │   └── user.service.test.ts
// │   └── utils/
// │       └── validation.test.ts
// ├── tsconfig.json
// ├── package.json
// └── .eslintrc.json


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 6.2: Best Practices ===\n");

console.log("Request states:");
console.log("  idle:", renderState({ status: "idle" }));
console.log("  loading:", renderState({ status: "loading" }));
console.log("  success:", renderState({ status: "success", data: { name: "Rohit" } }));
console.log("  error:", renderState({ status: "error", error: new Error("Network timeout") }));
console.log("");

console.log("Boundary validation:");
try {
  const user = parseUserInput({ name: "Rohit", email: "rohit@example.com", age: 25 });
  processUser(user);
} catch (e) {
  console.log("Invalid:", e instanceof Error ? e.message : String(e));
}
console.log("");

console.log("Shape areas:");
console.log("  Circle (r=5):", area({ kind: "circle", radius: 5 }).toFixed(2));
console.log("  Rectangle (4x6):", area({ kind: "rectangle", width: 4, height: 6 }));
console.log("  Triangle (b=10, h=5):", area({ kind: "triangle", base: 10, height: 5 }));

console.log("\n✅ Best practices demonstrated successfully.");
