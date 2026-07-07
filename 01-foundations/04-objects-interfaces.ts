// ============================================================
//  LESSON 1.4 — Objects, Interfaces, and Type Aliases
// ============================================================
//
//  ANALOGY: Think of a type alias or interface like a blueprint.
//  A blueprint for a house says:
//  - It MUST have a foundation, walls, and a roof (required props)
//  - It MAY have a garage (optional props)
//  - The foundation MUST be concrete (specific types)
//
//  Any house built from this blueprint is guaranteed to have
//  those properties. TypeScript enforces the same guarantee
//  for your data structures.
// ============================================================


// ===========================
// OBJECT TYPES (Inline)
// ===========================

// You can type objects inline, but it gets messy fast:
function printUser(user: { name: string; age: number; email: string }): void {
  console.log(`${user.name} (${user.age}) — ${user.email}`);
}

// This works, but imagine repeating that type in 20 functions...
// Solution: Type aliases and interfaces.


// ===========================
// TYPE ALIASES
// ===========================

// A type alias gives a name to any type.
// Use 'type' keyword. Can represent ANY type: objects, unions, primitives, etc.

type UserId = string;  // Simple alias — adds semantic meaning
type Point = { x: number; y: number };  // Object shape
type StringOrNumber = string | number;  // Union type

// Object type alias with all the features:
type User = {
  id: UserId;
  name: string;
  email: string;
  age: number;
  isActive: boolean;
  role: "admin" | "editor" | "viewer";  // Literal type — only these values allowed
  middleName?: string;                   // Optional — may not exist
  readonly createdAt: Date;             // Readonly — cannot be changed after creation
};

// Creating a User:
const rohit: User = {
  id: "usr_001",
  name: "Rohit",
  email: "rohit@example.com",
  age: 25,
  isActive: true,
  role: "admin",
  createdAt: new Date(),
};

// rohit.createdAt = new Date();  // ❌ Error: readonly property
// rohit.role = "superadmin";     // ❌ Error: not in the literal union


// ===========================
// INTERFACES
// ===========================

// Interfaces define the "shape" of an object.
// Very similar to type aliases for objects, but with one superpower: EXTENSION.

interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  inStock: boolean;
}

// --- Interface extension (inheritance) ---
// This is the killer feature. Build types by composing smaller ones.

interface DigitalProduct extends Product {
  downloadUrl: string;
  fileSize: number;
  format: "pdf" | "epub" | "mp4";
}

interface PhysicalProduct extends Product {
  weight: number;
  dimensions: { width: number; height: number; depth: number };
  shippingCost: number;
}

const ebook: DigitalProduct = {
  id: "prod_001",
  name: "TypeScript Mastery",
  price: 29.99,
  description: "Learn TypeScript from scratch",
  inStock: true,
  downloadUrl: "https://example.com/download/ts-mastery",
  fileSize: 15_000_000,  // 15MB (underscores for readability!)
  format: "pdf",
};

// --- Multiple interface extension ---
interface PremiumBundle extends DigitalProduct, PhysicalProduct {
  bundleDiscount: number;
}
// PremiumBundle now has ALL properties from both interfaces


// ===========================
// INTERFACE vs TYPE ALIAS — When to Use Which
// ===========================

// The community has debated this endlessly. Here's the pragmatic answer:

// USE INTERFACE WHEN:
// ✅ Defining the shape of objects (especially public APIs)
// ✅ You need to extend/inherit from other types
// ✅ You're defining a contract that classes will implement
// ✅ Working in a team — interfaces are the conventional choice for object shapes

// USE TYPE ALIAS WHEN:
// ✅ Defining union types: type Result = Success | Error
// ✅ Defining tuple types: type Pair = [string, number]
// ✅ Defining function types: type Handler = (req: Request) => Response
// ✅ Defining mapped/conditional types (advanced)
// ✅ You need intersection types: type Admin = User & { permissions: string[] }

// PRACTICAL RULE: Start with interfaces for objects. Use types for everything else.


// ===========================
// INTERFACE DECLARATION MERGING (Important for Reading Others' Code)
// ===========================

// Interfaces with the SAME NAME automatically merge.
// This is used extensively in library type definitions.

interface Window {
  myCustomProperty: string;
}
// This ADDS to the existing Window interface — it doesn't replace it.
// This is how libraries extend built-in types.

// Type aliases CANNOT merge:
// type Foo = { a: string };
// type Foo = { b: number };  // ❌ Error: Duplicate identifier


// ===========================
// READONLY AND OPTIONAL PROPERTIES (Deep Dive)
// ===========================

// --- Readonly ---
// Prevents accidental mutation. Critical for predictable, secure code.

interface Config {
  readonly host: string;
  readonly port: number;
  readonly databaseUrl: string;
  debug: boolean;  // This CAN be changed
}

const serverConfig: Config = {
  host: "localhost",
  port: 3000,
  databaseUrl: "postgres://localhost:5432/mydb",
  debug: true,
};

// serverConfig.host = "production-server";  // ❌ Error: readonly
serverConfig.debug = false;                 // ✅ OK — not readonly

// --- The Readonly<T> utility type ---
// Makes ALL properties readonly in one shot:
type FrozenUser = Readonly<User>;
// Now every property of User is readonly. We'll explore utility types in Level 6.


// --- Optional properties (?) ---
interface SearchQuery {
  term: string;           // Required — must always be present
  page?: number;          // Optional — may not exist
  limit?: number;         // Optional
  sortBy?: string;        // Optional
  order?: "asc" | "desc"; // Optional with literal type
}

function search(query: SearchQuery): void {
  console.log(`Searching for: "${query.term}"`);
  console.log(`Page: ${query.page ?? 1}`);        // ?? is "nullish coalescing" — default if undefined
  console.log(`Limit: ${query.limit ?? 20}`);
  console.log(`Sort: ${query.sortBy ?? "relevance"} ${query.order ?? "desc"}`);
}

search({ term: "typescript" });  // Minimal call — only required field
search({ term: "typescript", page: 2, limit: 50, sortBy: "date", order: "asc" });


// ===========================
// INDEX SIGNATURES (Dynamic Keys)
// ===========================

// When you don't know the exact property names ahead of time.
// Common for dictionaries, caches, and configs.

interface StringDictionary {
  [key: string]: string;  // Any string key maps to a string value
}

const env: StringDictionary = {
  NODE_ENV: "production",
  PORT: "3000",
  DATABASE_URL: "postgres://...",
};

// With our tsconfig's noUncheckedIndexedAccess: true,
// accessing env["ANYTHING"] returns string | undefined.
// This FORCES you to check before using — preventing runtime errors!
const port = env["PORT"];  // type is string | undefined
if (port !== undefined) {
  console.log("Port:", parseInt(port, 10));  // ✅ Safe — we checked
}

// Mixing known and dynamic properties:
interface ApiResponse {
  status: number;
  message: string;
  [key: string]: unknown;  // Allow extra fields of any type
}


// ===========================
// NESTED OBJECTS AND COMPOSITION
// ===========================

// Real-world data is deeply nested. TypeScript handles this beautifully.

interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

interface Company {
  name: string;
  industry: string;
  address: Address;        // Nested object type
  employees: Employee[];   // Array of another interface
}

interface Employee {
  name: string;
  position: string;
  department: string;
  startDate: Date;
  salary: number;
  address: Address;  // Reuse the same Address interface!
}

// The power: change Address once, and it updates everywhere.


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 1.4: Objects, Interfaces, Type Aliases ===\n");
printUser({ name: "Rohit", age: 25, email: "rohit@example.com" });
console.log("");
console.log("User object:", JSON.stringify(rohit, null, 2));
console.log("");
console.log("Product:", ebook.name, "—", ebook.format, "—", `$${ebook.price}`);
console.log("");
search({ term: "learn typescript" });
console.log("");
console.log("✅ Objects, interfaces, and type aliases demonstrated successfully.");
