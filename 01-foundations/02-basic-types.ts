// ============================================================
//  LESSON 1.2 — Basic Types: The Building Blocks
// ============================================================
//
//  ANALOGY: Types are like labels on boxes in a warehouse.
//  A box labeled "FRAGILE — GLASS" tells you:
//  - What's inside (glass items)
//  - How to handle it (carefully!)
//  - What NOT to put in it (heavy metal tools)
//
//  TypeScript types work the same way. They label your data
//  so you (and everyone else) know what it is and how to use it.
// ============================================================


// ===========================
// THE PRIMITIVE TYPES
// ===========================

// --- string ---
// Any text. Quotes required (single, double, or backtick).
let userName: string = "Rohit";
let greeting: string = `Hello, ${userName}!`;   // Template literal

// --- number ---
// All numbers: integers, floats, negative, hex, binary...
// TypeScript does NOT have separate int/float types like Java.
let age: number = 25;
let price: number = 19.99;
let hex: number = 0xff;          // 255
let binary: number = 0b1010;     // 10

// --- boolean ---
// true or false. That's it. Not 0/1, not "true"/"false".
let isLoggedIn: boolean = true;
let hasPermission: boolean = false;

// --- bigint ---
// For numbers larger than Number.MAX_SAFE_INTEGER (2^53 - 1)
// Used in cryptography, financial calculations, blockchain
let veryBigNumber: bigint = 9007199254740991n;  // Note the 'n' suffix

// --- symbol ---
// Guaranteed unique identifier. Used as object keys that can never collide.
let uniqueId: symbol = Symbol("id");
let anotherId: symbol = Symbol("id");  // Different from uniqueId!


// ===========================
// THE SPECIAL TYPES
// ===========================

// --- null and undefined ---
// They mean different things! This distinction matters.
//
// undefined = "this variable exists but has no value yet"
// null = "this variable intentionally has no value"
//
// Think of a form: an empty field is undefined.
// A field where you deliberately wrote "N/A" is null.

let middleName: string | undefined = undefined;  // We'll learn about | (union) soon
let deletedUser: string | null = null;

// --- void ---
// "This function returns nothing." Used only for function return types.
function logMessage(msg: string): void {
  console.log(msg);
  // No return statement — that's void
}

// --- never ---
// "This function NEVER returns." It either throws or loops forever.
// This is a SECURITY tool — it guarantees exhaustive handling.
function throwError(message: string): never {
  throw new Error(message);
}

// --- unknown ---
// "I don't know what type this is, but I'll CHECK before using it."
// This is the SAFE version of 'any'. Always prefer unknown over any.
let userInput: unknown = "could be anything";

// You MUST narrow the type before using it:
if (typeof userInput === "string") {
  console.log(userInput.toUpperCase());  // ✅ Safe — we checked first
}
// console.log(userInput.toUpperCase());  // ❌ Error — haven't checked!

// --- any ---
// "Turn off type checking for this value."
// ⚠️ WARNING: 'any' is a code smell. It defeats the purpose of TypeScript.
// Use it ONLY when migrating JS to TS or dealing with truly dynamic data.
// Even then, prefer 'unknown' and narrow the type.
let dangerousValue: any = "anything goes";
dangerousValue = 42;
dangerousValue = { nested: { deep: true } };
// dangerousValue.nonExistentMethod();  // ← Uncomment to see: No TS error, but CRASHES at runtime!


// ===========================
// TYPE ANNOTATIONS vs TYPE INFERENCE
// ===========================

// TYPE ANNOTATION: You explicitly write the type.
let explicitAge: number = 25;

// TYPE INFERENCE: TypeScript figures it out from the value.
let inferredAge = 25;  // TypeScript knows this is a number

// BEST PRACTICE: Let TypeScript infer when it's obvious.
// Annotate when inference isn't clear or when defining function signatures.

// ✅ Good — inference is obvious:
let name1 = "Alice";           // TypeScript infers string
let count = 0;                 // TypeScript infers number
let items = [1, 2, 3];        // TypeScript infers number[]

// ✅ Good — annotation adds clarity:
let userId: string = getFromDatabase();  // Not obvious what getFromDatabase returns
function calculate(x: number, y: number): number {  // Function signatures should be explicit
  return x * y;
}

// ❌ Bad — redundant annotation (the type is obvious):
let redundant: string = "hello";  // We can see it's a string!

// Helper function for the example above
function getFromDatabase(): string {
  return "user_123";
}


// ===========================
// ARRAYS AND TUPLES
// ===========================

// --- Arrays ---
// Two equivalent syntaxes. Pick one and be consistent.
let numbers: number[] = [1, 2, 3, 4, 5];
let names: Array<string> = ["Alice", "Bob", "Charlie"];

// TypeScript prevents mixing types:
// numbers.push("hello");  // ❌ Error: string is not number

// --- Readonly arrays ---
// Prevents mutation. Critical for security and predictable code.
const config: readonly string[] = ["production", "us-east-1"];
// config.push("new-value");  // ❌ Error: push doesn't exist on readonly array
// config[0] = "staging";     // ❌ Error: readonly

// --- Tuples ---
// Fixed-length arrays where each position has a specific type.
// Think of them as "named positions" without the names.

// An HTTP response: [statusCode, body, headers]
let response: [number, string, Record<string, string>] = [
  200,
  '{"user": "Rohit"}',
  { "content-type": "application/json" }
];

// Destructuring makes tuples readable:
const [statusCode, body, headers] = response;
console.log(`Status: ${statusCode}`);  // 200

// Named tuples (TS 4.0+) — even better readability:
type HttpResponse = [status: number, body: string, headers: Record<string, string>];

// --- Tuple gotcha ---
// TypeScript allows push() on tuples! This is a known limitation.
// Use readonly tuples to prevent it:
type SafePoint = readonly [x: number, y: number];
const origin: SafePoint = [0, 0];
// origin.push(3);  // ❌ Error with readonly


// ===========================
// ENUMS
// ===========================

// Enums define a set of named constants.
// BEST PRACTICE: Use const enums or string literal unions instead.

// Numeric enum (avoid — values are meaningless numbers):
enum Direction {
  Up,      // 0
  Down,    // 1
  Left,    // 2
  Right    // 3
}

// String enum (better — values are readable):
enum LogLevel {
  Debug = "DEBUG",
  Info = "INFO",
  Warn = "WARN",
  Error = "ERROR",
}

function log(message: string, level: LogLevel): void {
  console.log(`[${level}] ${message}`);
}

log("Server started", LogLevel.Info);

// const enum (best for enums — completely inlined, zero runtime cost):
const enum HttpStatus {
  OK = 200,
  NotFound = 404,
  ServerError = 500,
}
// HttpStatus.OK becomes just `200` in compiled JS — no enum object exists.

// BUT — the modern TypeScript way is often to skip enums entirely:
type LogLevelModern = "DEBUG" | "INFO" | "WARN" | "ERROR";
// This is called a "string literal union type" — we'll cover it in Level 3.
// It's simpler, has no runtime cost, and works better with type narrowing.


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 1.2: Basic Types ===\n");

console.log("userName:", userName, "(type: string)");
console.log("age:", age, "(type: number)");
console.log("isLoggedIn:", isLoggedIn, "(type: boolean)");
console.log("veryBigNumber:", veryBigNumber.toString(), "(type: bigint)");
console.log("");
console.log("Type inference demo:");
console.log("  name1 =", name1, "— TS inferred 'string'");
console.log("  count =", count, "— TS inferred 'number'");
console.log("");
console.log("Array:", numbers);
console.log("Tuple:", response);
console.log("");
log("TypeScript is awesome", LogLevel.Debug);
console.log("");
console.log("✅ All basic types demonstrated successfully.");
