// ============================================================
//  LESSON 1.3 — Functions: The Heart of TypeScript
// ============================================================
//
//  ANALOGY: A function signature is like a restaurant menu.
//  The menu tells you:
//  - What you need to provide (your order — the parameters)
//  - What you'll get back (the dish — the return type)
//
//  Without a menu (untyped JS), you order "something" and hope
//  for the best. With TypeScript, the menu is explicit:
//  order(appetizer: Soup, main: Steak): FullMeal
// ============================================================


// ===========================
// BASIC FUNCTION TYPES
// ===========================

// --- Function with type annotations ---
// ALWAYS annotate parameter types. Return types are optional but recommended.
function add(a: number, b: number): number {
  return a + b;
}

// --- Arrow function ---
// Same rules apply. Arrow functions are just shorter syntax.
const multiply = (a: number, b: number): number => a * b;

// --- Why annotate return types? ---
// 1. Documents intent — what SHOULD it return?
// 2. Catches accidental return type changes
// 3. Makes code readable without reading the body

// Without return annotation, a subtle bug can slip in:
function divideUnsafe(a: number, b: number) {
  if (b === 0) {
    return "Cannot divide by zero";  // Oops! Returns string sometimes
  }
  return a / b;  // Returns number
}
// TypeScript infers: number | string — probably not what you wanted!

// With return annotation, TypeScript catches the bug:
// function divideSafe(a: number, b: number): number {
//   if (b === 0) {
//     return "Cannot divide by zero";  // ❌ Error: string is not number
//   }
//   return a / b;
// }

// The correct approach:
function divideSafe(a: number, b: number): number {
  if (b === 0) {
    throw new Error("Cannot divide by zero");  // ✅ Throws instead of returning wrong type
  }
  return a / b;
}


// ===========================
// OPTIONAL AND DEFAULT PARAMETERS
// ===========================

// --- Optional parameters (?) ---
// Must come AFTER required parameters.
function greet(name: string, title?: string): string {
  if (title) {
    return `Hello, ${title} ${name}!`;
  }
  return `Hello, ${name}!`;
}

console.log(greet("Rohit"));           // "Hello, Rohit!"
console.log(greet("Rohit", "Mr."));    // "Hello, Mr. Rohit!"

// --- Default parameters ---
// Provide a fallback value. The type is inferred from the default.
function createUser(
  name: string,
  role: string = "viewer",
  isActive: boolean = true
): { name: string; role: string; isActive: boolean } {
  return { name, role, isActive };
}

console.log(createUser("Alice"));                    // { name: "Alice", role: "viewer", isActive: true }
console.log(createUser("Bob", "admin"));             // { name: "Bob", role: "admin", isActive: true }
console.log(createUser("Charlie", "editor", false)); // { name: "Charlie", role: "editor", isActive: false }


// ===========================
// REST PARAMETERS
// ===========================

// Collect remaining arguments into an array.
// The rest parameter MUST be the last parameter.
function sum(...numbers: number[]): number {
  return numbers.reduce((total, n) => total + n, 0);
}

console.log(sum(1, 2, 3));        // 6
console.log(sum(10, 20, 30, 40)); // 100

// Typed rest parameters for a logging function:
function logWithContext(context: string, ...messages: string[]): void {
  messages.forEach(msg => console.log(`[${context}] ${msg}`));
}

logWithContext("AUTH", "User logged in", "Session created", "Token issued");


// ===========================
// FUNCTION TYPES (Type Aliases for Functions)
// ===========================

// You can define a "shape" for functions, just like for objects.
// This is how you type callbacks, event handlers, middleware, etc.

type MathOperation = (a: number, b: number) => number;

const addition: MathOperation = (a, b) => a + b;
const subtraction: MathOperation = (a, b) => a - b;

// Using function types for callbacks (very common pattern):
function applyOperation(
  x: number,
  y: number,
  operation: MathOperation
): number {
  return operation(x, y);
}

console.log(applyOperation(10, 5, addition));     // 15
console.log(applyOperation(10, 5, subtraction));  // 5

// Real-world: Express-style middleware type
type Middleware = (
  req: { url: string; method: string },
  res: { send: (body: string) => void },
  next: () => void
) => void;

const authMiddleware: Middleware = (req, res, next) => {
  console.log(`[AUTH] ${req.method} ${req.url}`);
  next();
};


// ===========================
// FUNCTION OVERLOADS
// ===========================

// Sometimes a function behaves differently based on its input types.
// Overloads let you describe these different "modes."

// Overload signatures (what callers see):
function parseInput(input: string): string[];
function parseInput(input: number): number[];
function parseInput(input: string | number): string[] | number[];

// Implementation signature (what actually runs):
function parseInput(input: string | number): string[] | number[] {
  if (typeof input === "string") {
    return input.split(",").map(s => s.trim());
  }
  return Array.from({ length: input }, (_, i) => i);
}

console.log(parseInput("a, b, c"));  // ["a", "b", "c"] — TypeScript knows it's string[]
console.log(parseInput(5));           // [0, 1, 2, 3, 4] — TypeScript knows it's number[]


// ===========================
// NEVER TYPE IN FUNCTIONS
// ===========================

// 'never' means "this function can never return normally."
// Two cases: it THROWS or it loops FOREVER.

// Case 1: Always throws
function panic(message: string): never {
  throw new Error(`FATAL: ${message}`);
}

// Case 2: Infinite loop (rare, but used in event loops)
// function eventLoop(): never {
//   while (true) {
//     processEvents();
//   }
// }

// WHY 'never' MATTERS FOR SECURITY:
// It enables EXHAUSTIVE CHECKING — the compiler guarantees you handle every case.

type UserRole = "admin" | "editor" | "viewer";

function getPermissions(role: UserRole): string[] {
  switch (role) {
    case "admin":
      return ["read", "write", "delete", "manage-users"];
    case "editor":
      return ["read", "write"];
    case "viewer":
      return ["read"];
    default:
      // If someone adds a new role and forgets to handle it here,
      // TypeScript will show an error on this line:
      const exhaustiveCheck: never = role;
      throw new Error(`Unhandled role: ${exhaustiveCheck}`);
  }
}
// This is called the "exhaustive switch" pattern. Learn it. Use it. Love it.


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 1.3: Functions ===\n");
console.log("add(3, 4) =", add(3, 4));
console.log("multiply(3, 4) =", multiply(3, 4));
console.log("divideSafe(10, 3) =", divideSafe(10, 3));
console.log("");
console.log("greet('Rohit') =", greet("Rohit"));
console.log("greet('Rohit', 'Mr.') =", greet("Rohit", "Mr."));
console.log("");
console.log("sum(1,2,3,4,5) =", sum(1, 2, 3, 4, 5));
console.log("");
console.log("Permissions for 'admin':", getPermissions("admin"));
console.log("Permissions for 'viewer':", getPermissions("viewer"));
console.log("");
console.log("✅ All function types demonstrated successfully.");
