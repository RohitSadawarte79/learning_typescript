// ============================================================
//  LESSON 6.1 — Error Handling Patterns
// ============================================================
//
//  Error handling is where most TypeScript codebases fail.
//  JavaScript's try/catch is untyped — 'catch(e)' gives you
//  'unknown'. TypeScript adds patterns to make error handling
//  PREDICTABLE, TYPE-SAFE, and EXHAUSTIVE.
//
//  This lesson covers patterns used in production systems.
// ============================================================


// ===========================
// PROBLEM: JavaScript's catch is untyped
// ===========================

// try {
//   riskyOperation();
// } catch (error) {
//   // 'error' is 'unknown' in TypeScript (since TS 4.4)
//   // You don't know if it's an Error, a string, or null!
//   console.log(error.message);  // ❌ Error: 'error' is 'unknown'
// }


// ===========================
// PATTERN 1: Safe Error Catching
// ===========================

function safeStringify(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Unknown error occurred";
}

function riskyOperation(): void {
  throw new Error("Something went wrong");
}

try {
  riskyOperation();
} catch (error) {
  console.log("Caught:", safeStringify(error));  // ✅ Safe
}


// ===========================
// PATTERN 2: Custom Error Classes (Error Hierarchy)
// ===========================

// Define specific error types for your domain.
// This lets you handle different errors differently.

class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number,
    public readonly isOperational: boolean = true,
  ) {
    super(message);
    this.name = "AppError";
    // Fix the prototype chain (necessary in TypeScript)
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(
      `${resource} with id '${id}' not found`,
      "NOT_FOUND",
      404,
    );
    this.name = "NotFoundError";
  }
}

class ValidationError extends AppError {
  constructor(
    public readonly field: string,
    public readonly reason: string,
  ) {
    super(
      `Validation failed for '${field}': ${reason}`,
      "VALIDATION_ERROR",
      400,
    );
    this.name = "ValidationError";
  }
}

class AuthenticationError extends AppError {
  constructor(message: string = "Authentication required") {
    super(message, "AUTH_ERROR", 401);
    this.name = "AuthenticationError";
  }
}

class AuthorizationError extends AppError {
  constructor(action: string) {
    super(
      `Not authorized to perform: ${action}`,
      "FORBIDDEN",
      403,
    );
    this.name = "AuthorizationError";
  }
}

// Usage:
function findUser(id: string): { id: string; name: string } {
  if (id === "unknown") {
    throw new NotFoundError("User", id);
  }
  if (id === "") {
    throw new ValidationError("id", "cannot be empty");
  }
  return { id, name: "Rohit" };
}

// Typed error handling:
function handleRequest(userId: string): void {
  try {
    const user = findUser(userId);
    console.log("Found user:", user);
  } catch (error) {
    if (error instanceof NotFoundError) {
      console.log(`404: ${error.message}`);
    } else if (error instanceof ValidationError) {
      console.log(`400: ${error.field} — ${error.reason}`);
    } else if (error instanceof AppError) {
      console.log(`${error.statusCode}: ${error.message}`);
    } else {
      console.log("Unexpected error:", safeStringify(error));
      // In production: report to error tracking service
    }
  }
}


// ===========================
// PATTERN 3: Result Type (No Exceptions)
// ===========================

// Instead of throwing, return a Result that is either success or failure.
// This is the pattern used in Rust, Go, and functional programming.
// It makes error handling EXPLICIT and UNAVOIDABLE.

type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

// Helper functions to create results:
function ok<T>(data: T): Result<T, never> {
  return { success: true, data };
}

function fail<E>(error: E): Result<never, E> {
  return { success: false, error };
}

// Using Result instead of throwing:
function parseEmail(input: string): Result<string, string> {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) {
    return fail("Email cannot be empty");
  }
  if (!trimmed.includes("@")) {
    return fail("Email must contain @");
  }
  if (!trimmed.includes(".")) {
    return fail("Email must contain a domain");
  }
  return ok(trimmed);
}

function parseAge(input: string): Result<number, string> {
  const num = parseInt(input, 10);
  if (isNaN(num)) {
    return fail("Age must be a number");
  }
  if (num < 0 || num > 150) {
    return fail("Age must be between 0 and 150");
  }
  return ok(num);
}

// Composing results:
interface RegistrationData {
  email: string;
  age: number;
}

function validateRegistration(
  email: string,
  ageStr: string
): Result<RegistrationData, string[]> {
  const errors: string[] = [];

  const emailResult = parseEmail(email);
  const ageResult = parseAge(ageStr);

  if (!emailResult.success) errors.push(emailResult.error);
  if (!ageResult.success) errors.push(ageResult.error);

  if (errors.length > 0) {
    return fail(errors);
  }

  // Both must be successful at this point
  return ok({
    email: (emailResult as { success: true; data: string }).data,
    age: (ageResult as { success: true; data: number }).data,
  });
}

const regResult = validateRegistration("rohit@example.com", "25");
if (regResult.success) {
  console.log("Registration valid:", regResult.data);
} else {
  console.log("Validation errors:", regResult.error);
}


// ===========================
// PATTERN 4: Branded Types for Validation
// ===========================

// A branded type ensures a value has been VALIDATED.
// Once you have a ValidatedEmail, you KNOW it's valid — the type guarantees it.

type Brand<T, B> = T & { readonly __brand: B };

type ValidatedEmail = Brand<string, "ValidatedEmail">;
type PositiveNumber = Brand<number, "PositiveNumber">;
type UserId = Brand<string, "UserId">;

// Validation functions that produce branded types:
function validateEmail(input: string): ValidatedEmail {
  const email = input.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError("email", "Invalid email format");
  }
  return email as ValidatedEmail;  // Cast is safe — we validated
}

function validatePositive(input: number): PositiveNumber {
  if (input <= 0 || !Number.isFinite(input)) {
    throw new ValidationError("number", "Must be positive and finite");
  }
  return input as PositiveNumber;
}

// Functions that REQUIRE validated data:
function sendEmail(to: ValidatedEmail, subject: string): void {
  console.log(`Sending "${subject}" to ${to}`);
}

function charge(amount: PositiveNumber): void {
  console.log(`Charging $${amount}`);
}

// You CAN'T pass raw strings — must validate first:
// sendEmail("maybe-valid", "Hello");           // ❌ Error: string is not ValidatedEmail
const email = validateEmail("rohit@example.com");
sendEmail(email, "Hello");                       // ✅ Validated!

// charge(-50);                                  // ❌ Error: number is not PositiveNumber
const amount = validatePositive(29.99);
charge(amount);                                   // ✅ Validated!


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 6.1: Error Handling Patterns ===\n");

handleRequest("usr_001");
handleRequest("unknown");
handleRequest("");
console.log("");

console.log("Result pattern:");
console.log("  Valid:", parseEmail("Rohit@Example.com"));
console.log("  Invalid:", parseEmail("not-an-email"));
console.log("");

console.log("Registration:", validateRegistration("rohit@example.com", "25"));
console.log("Bad registration:", validateRegistration("bad", "abc"));

console.log("\n✅ Error handling patterns demonstrated successfully.");
