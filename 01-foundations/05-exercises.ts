// ============================================================
//  LEVEL 1 EXERCISES — Test Your Foundations
// ============================================================
//
//  Instructions:
//  1. Read each exercise carefully
//  2. Replace the `// YOUR CODE HERE` comments with your solution
//  3. Run this file: npx tsx 01-foundations/05-exercises.ts
//  4. All exercises should compile WITHOUT errors
//  5. The console output should show all tests passing
// ============================================================


// ===========================
// EXERCISE 1: Type the variables
// ===========================
// Add the correct type annotations to these variables.
// Don't use 'any'!

// YOUR CODE HERE: Add type annotations
let productName = "Laptop Pro";          // What type?
let productPrice = 999.99;              // What type?
let isAvailable = true;                 // What type?
let tags = ["electronics", "computer"]; // What type?
let rating = undefined;                 // What type should this be? (it will hold a number later)


// ===========================
// EXERCISE 2: Fix the function
// ===========================
// This function has type errors. Fix them WITHOUT changing the logic.

function calculateDiscount(price: any, discountPercent: any): any {
  if (discountPercent > 100 || discountPercent < 0) {
    return "Invalid discount";  // ← This is a problem. How should errors be handled?
  }
  return price * (1 - discountPercent / 100);
}


// ===========================
// EXERCISE 3: Create an interface
// ===========================
// Define a `BlogPost` interface with these properties:
// - id: a string
// - title: a string
// - content: a string
// - author: a string
// - publishedAt: a Date
// - tags: an array of strings
// - likes: a number
// - isDraft: a boolean
// - subtitle: an OPTIONAL string

// YOUR CODE HERE: Define the BlogPost interface


// Then create a variable `myPost` that satisfies the BlogPost interface:

// YOUR CODE HERE: Create myPost


// ===========================
// EXERCISE 4: Exhaustive switch
// ===========================
// Complete this function so it handles ALL cases.
// Use the 'never' trick to ensure exhaustiveness.

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

function describeMethod(method: HttpMethod): string {
  // YOUR CODE HERE: Implement a switch statement that handles every HttpMethod
  // Each case should return a description like "Retrieves data" for GET, etc.
  return ""; // Remove this placeholder
}


// ===========================
// EXERCISE 5: Complex object with readonly
// ===========================
// Create a type alias `ServerConfig` with:
// - host: string (readonly)
// - port: number (readonly)
// - ssl: boolean
// - allowedOrigins: a readonly array of strings
// - database: an object with:
//     - url: string (readonly)
//     - maxConnections: number
//     - timeout: number
//
// Then create a valid ServerConfig object.

// YOUR CODE HERE: Define ServerConfig type and create an object


// ===========================
// SELF-CHECK: Run this file
// ===========================

console.log("\n=== Level 1 Exercises ===\n");

// Exercise 1 checks
console.log("Exercise 1:");
console.log("  productName:", typeof productName === "string" ? "✅" : "❌");
console.log("  productPrice:", typeof productPrice === "number" ? "✅" : "❌");
console.log("  isAvailable:", typeof isAvailable === "boolean" ? "✅" : "❌");
console.log("  tags:", Array.isArray(tags) ? "✅" : "❌");

// Exercise 2 checks
console.log("\nExercise 2:");
const discounted = calculateDiscount(100, 20);
console.log("  calculateDiscount(100, 20):", discounted === 80 ? "✅" : "❌", `(got ${discounted})`);
// Check that invalid discounts throw instead of returning strings:
try {
  calculateDiscount(100, 150);
  console.log("  Invalid discount handling: ❌ (should have thrown)");
} catch {
  console.log("  Invalid discount handling: ✅ (threw error correctly)");
}

// Exercise 3 checks — uncomment when you've created myPost:
// console.log("\nExercise 3:");
// console.log("  myPost.title:", typeof myPost.title === "string" ? "✅" : "❌");
// console.log("  myPost.tags:", Array.isArray(myPost.tags) ? "✅" : "❌");
// console.log("  myPost.publishedAt:", myPost.publishedAt instanceof Date ? "✅" : "❌");

// Exercise 4 checks
console.log("\nExercise 4:");
console.log("  GET:", describeMethod("GET") !== "" ? "✅" : "❌");
console.log("  POST:", describeMethod("POST") !== "" ? "✅" : "❌");
console.log("  DELETE:", describeMethod("DELETE") !== "" ? "✅" : "❌");

// Exercise 5 checks — uncomment when you've created the config:
// console.log("\nExercise 5:");
// console.log("  ServerConfig created:", typeof myServerConfig !== "undefined" ? "✅" : "❌");

console.log("\n📝 Complete all exercises, then run: npx tsx 01-foundations/05-exercises.ts");
