// ============================================================
//  LESSON 2.1 — Union Types and Intersection Types
// ============================================================
//
//  ANALOGY: Think of types as sets of values.
//
//  UNION ( | ): "Either this OR that"
//  Like a vending machine that accepts coins OR bills.
//  type Payment = Coin | Bill;
//
//  INTERSECTION ( & ): "Both this AND that"
//  Like a person who is BOTH an employee AND a customer.
//  type EmployeeCustomer = Employee & Customer;
// ============================================================


// ===========================
// UNION TYPES ( | )
// ===========================

// A value that can be one of several types.
// This is one of TypeScript's most powerful features.

// Simple union:
type StringOrNumber = string | number;

function formatId(id: StringOrNumber): string {
  // TypeScript forces you to handle BOTH cases
  if (typeof id === "string") {
    return id.toUpperCase();   // ✅ TS knows it's a string here
  }
  return `#${id.toString().padStart(6, "0")}`;  // ✅ TS knows it's a number here
}

console.log(formatId("abc"));    // "ABC"
console.log(formatId(42));       // "#000042"

// --- Literal type unions (extremely common) ---
// Instead of 'string', you list the EXACT values allowed.

type Theme = "light" | "dark" | "system";
type HttpStatus = 200 | 201 | 400 | 401 | 403 | 404 | 500;

function applyTheme(theme: Theme): void {
  console.log(`Applying ${theme} theme`);
}

applyTheme("dark");     // ✅
// applyTheme("blue");  // ❌ Error: "blue" is not assignable to Theme

// --- Discriminated unions (THE most important pattern in TypeScript) ---
// Objects with a common "tag" field that tells you which variant it is.
// This is how you model "one of several shapes" safely.

type ApiResult =
  | { status: "success"; data: unknown; timestamp: Date }
  | { status: "error"; message: string; code: number }
  | { status: "loading" };

function handleResult(result: ApiResult): void {
  switch (result.status) {
    case "success":
      console.log("Data:", result.data);       // ✅ TS knows data exists here
      console.log("Time:", result.timestamp);   // ✅ TS knows timestamp exists here
      break;
    case "error":
      console.log("Error:", result.message);    // ✅ TS knows message exists here
      console.log("Code:", result.code);        // ✅ TS knows code exists here
      break;
    case "loading":
      console.log("Still loading...");
      break;
    default:
      const _exhaustive: never = result;  // Exhaustiveness check!
      throw new Error(`Unhandled status: ${_exhaustive}`);
  }
}

// This pattern is used EVERYWHERE:
// - React state management (Redux uses discriminated unions)
// - API responses
// - Form validation results
// - Database query results
// - Event systems


// ===========================
// INTERSECTION TYPES ( & )
// ===========================

// Combines multiple types into one. The result has ALL properties.

type HasName = { name: string };
type HasEmail = { email: string };
type HasAge = { age: number };

// An intersection — must satisfy ALL three types:
type Person = HasName & HasEmail & HasAge;

const person: Person = {
  name: "Rohit",
  email: "rohit@example.com",
  age: 25,
  // Missing any property would be an error
};

// --- Practical use: Adding capabilities to existing types ---

type WithTimestamps = {
  createdAt: Date;
  updatedAt: Date;
};

type WithId = {
  id: string;
};

type WithSoftDelete = {
  deletedAt: Date | null;
  isDeleted: boolean;
};

// Build a database entity by composing traits:
type DatabaseEntity = WithId & WithTimestamps & WithSoftDelete;

interface BlogPost {
  title: string;
  content: string;
  author: string;
}

// A BlogPost stored in the database has all BlogPost fields
// PLUS all DatabaseEntity fields:
type StoredBlogPost = BlogPost & DatabaseEntity;

const post: StoredBlogPost = {
  // BlogPost fields
  title: "Learning TypeScript",
  content: "TypeScript is amazing...",
  author: "Rohit",
  // DatabaseEntity fields
  id: "post_001",
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  isDeleted: false,
};


// ===========================
// UNION vs INTERSECTION — Mental Model
// ===========================

// UNION (|): FEWER guaranteed properties (only the shared ones)
type CatOrDog = { name: string; meows: boolean } | { name: string; barks: boolean };
// You can only access .name (shared). You must narrow to access meows or barks.

// INTERSECTION (&): MORE guaranteed properties (all of them)
type CatDogHybrid = { name: string; meows: boolean } & { name: string; barks: boolean };
// You can access .name, .meows, AND .barks — it has everything.


// ===========================
// TYPE NARROWING — Making Unions Safe
// ===========================

// TypeScript's control flow analysis automatically narrows types
// when you use certain checks. This is called "type narrowing."

// --- typeof narrowing ---
function processValue(value: string | number | boolean): string {
  if (typeof value === "string") {
    return value.toUpperCase();  // TS knows: string
  }
  if (typeof value === "number") {
    return value.toFixed(2);     // TS knows: number
  }
  return value ? "true" : "false";  // TS knows: boolean
}

// --- Truthiness narrowing ---
function greetUser(name: string | null | undefined): string {
  if (name) {
    return `Hello, ${name}!`;  // TS knows: string (truthy)
  }
  return "Hello, stranger!";   // TS knows: null | undefined | ""
}

// --- Equality narrowing ---
function compare(a: string | number, b: string | boolean): void {
  if (a === b) {
    // The only way a === b is if both are strings
    console.log(a.toUpperCase());  // TS knows: string
    console.log(b.toUpperCase());  // TS knows: string
  }
}

// --- 'in' operator narrowing ---
type Fish = { swim: () => void };
type Bird = { fly: () => void };

function move(animal: Fish | Bird): void {
  if ("swim" in animal) {
    animal.swim();  // TS knows: Fish
  } else {
    animal.fly();   // TS knows: Bird
  }
}

// --- instanceof narrowing ---
function formatDate(date: Date | string): string {
  if (date instanceof Date) {
    return date.toISOString();   // TS knows: Date
  }
  return new Date(date).toISOString();  // TS knows: string
}


// ===========================
// CUSTOM TYPE GUARDS (User-Defined)
// ===========================

// When built-in narrowing isn't enough, write your own type guard.
// A type guard is a function that returns `value is Type`.

interface AdminUser {
  role: "admin";
  name: string;
  permissions: string[];
}

interface RegularUser {
  role: "user";
  name: string;
  subscription: "free" | "pro";
}

type AppUser = AdminUser | RegularUser;

// Type guard function — note the return type `user is AdminUser`
function isAdmin(user: AppUser): user is AdminUser {
  return user.role === "admin";
}

function showDashboard(user: AppUser): void {
  console.log(`Welcome, ${user.name}!`);
  if (isAdmin(user)) {
    console.log("Admin permissions:", user.permissions);  // ✅ Safe
  } else {
    console.log("Subscription:", user.subscription);      // ✅ Safe
  }
}

// --- Assertion functions (TS 3.7+) ---
// Instead of returning a boolean, they THROW if the assertion fails.
// After calling them, TypeScript knows the type is narrowed.

function assertIsString(value: unknown): asserts value is string {
  if (typeof value !== "string") {
    throw new Error(`Expected string, got ${typeof value}`);
  }
}

function processInput(input: unknown): void {
  assertIsString(input);
  // After the assertion, TypeScript knows input is a string:
  console.log(input.toUpperCase());  // ✅ Safe
}


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 2.1: Unions, Intersections, Narrowing ===\n");

console.log(formatId("abc"));
console.log(formatId(42));
console.log("");

handleResult({ status: "success", data: { id: 1 }, timestamp: new Date() });
handleResult({ status: "error", message: "Not found", code: 404 });
handleResult({ status: "loading" });
console.log("");

console.log("Person:", person);
console.log("");

showDashboard({ role: "admin", name: "Rohit", permissions: ["all"] });
showDashboard({ role: "user", name: "Alice", subscription: "pro" });

console.log("\n✅ Unions, intersections, and narrowing demonstrated successfully.");
