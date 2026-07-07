// ============================================================
//  LESSON 2.2 — Generics: Writing Reusable, Type-Safe Code
// ============================================================
//
//  ANALOGY: A generic is like a shipping container.
//  The container doesn't care what's inside — electronics,
//  food, or furniture. But once you LABEL it "Electronics",
//  the system guarantees you won't accidentally open it
//  and find bananas.
//
//  Generics let you write code that works with ANY type,
//  while KEEPING the type information as it flows through.
//
//  Without generics: "I put something in, I get something out"
//  With generics:    "I put a number in, I get a number out"
// ============================================================


// ===========================
// THE PROBLEM GENERICS SOLVE
// ===========================

// Without generics, you face a terrible choice:

// Option A: Be specific (but repeat yourself for every type)
function firstString(arr: string[]): string | undefined {
  return arr[0];
}
function firstNumber(arr: number[]): number | undefined {
  return arr[0];
}
// You'd need firstBoolean, firstUser, firstProduct...

// Option B: Use 'any' (but lose type safety)
function firstAny(arr: any[]): any {
  return arr[0];
}
const item = firstAny([1, 2, 3]);
// item is 'any' — TypeScript doesn't know it's a number.
// item.toUpperCase() would compile but crash at runtime.

// Option C: Use generics ✅ (the best of both worlds)
function first<T>(arr: T[]): T | undefined {
  return arr[0];
}

const num = first([1, 2, 3]);        // TypeScript infers: number | undefined
const str = first(["a", "b", "c"]);  // TypeScript infers: string | undefined

// TypeScript REMEMBERS what T was. No type information lost.


// ===========================
// GENERIC FUNCTIONS
// ===========================

// --- Identity function (simplest possible generic) ---
function identity<T>(value: T): T {
  return value;
}

const x = identity(42);       // T is inferred as number (so x: number)
const y = identity("hello");  // T is inferred as string (so y: string)

// --- Multiple type parameters ---
function pair<A, B>(first: A, second: B): [A, B] {
  return [first, second];
}

const p = pair("name", 42);   // [string, number]
const q = pair(true, [1, 2]); // [boolean, number[]]

// --- Generic function that transforms data ---
function map<T, U>(arr: T[], transform: (item: T) => U): U[] {
  return arr.map(transform);
}

const numbers = [1, 2, 3, 4, 5];
const doubled = map(numbers, n => n * 2);      // number[]
const strings = map(numbers, n => n.toString()); // string[]

console.log("Doubled:", doubled);     // [2, 4, 6, 8, 10]
console.log("Strings:", strings);     // ["1", "2", "3", "4", "5"]


// ===========================
// GENERIC CONSTRAINTS (extends)
// ===========================

// Sometimes T can't be ANYTHING — it needs to have certain properties.
// Use 'extends' to constrain what types are allowed.

// Problem: This won't work because T might not have .length
// function getLength<T>(value: T): number {
//   return value.length;  // ❌ Error: T doesn't have .length
// }

// Solution: Constrain T to types that have .length
interface HasLength {
  length: number;
}

function getLength<T extends HasLength>(value: T): number {
  return value.length;  // ✅ T is guaranteed to have .length
}

console.log(getLength("hello"));     // 5 (strings have .length)
console.log(getLength([1, 2, 3]));   // 3 (arrays have .length)
// getLength(42);                    // ❌ Error: number doesn't have .length

// --- The 'keyof' constraint (extremely useful) ---
// Safely access properties of an object by key name.

function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const user = { name: "Rohit", age: 25, email: "rohit@example.com" };

const name1 = getProperty(user, "name");   // string
const age = getProperty(user, "age");     // number
// getProperty(user, "phone");            // ❌ Error: "phone" is not a key of user

// This prevents accessing non-existent properties at compile time.
// Imagine calling this with user input — without keyof, you'd get undefined at runtime.


// ===========================
// GENERIC INTERFACES AND TYPE ALIASES
// ===========================

// --- Generic interface: API Response wrapper ---
interface ApiResponse<T> {
  data: T;
  status: number;
  message: string;
  timestamp: Date;
}

// Different response types, all sharing the same wrapper structure:
type UserResponse = ApiResponse<{ name: string; email: string }>;
type ProductResponse = ApiResponse<{ name: string; price: number }>;
type ListResponse<T> = ApiResponse<{ items: T[]; total: number; page: number }>;

const userResp: UserResponse = {
  data: { name: "Rohit", email: "rohit@example.com" },
  status: 200,
  message: "OK",
  timestamp: new Date(),
};

// --- Generic type alias: Result type (very common pattern) ---
type Result<T, E = Error> = 
  | { ok: true; value: T }
  | { ok: false; error: E };

function divide(a: number, b: number): Result<number, string> {
  if (b === 0) {
    return { ok: false, error: "Division by zero" };
  }
  return { ok: true, value: a / b };
}

const result = divide(10, 3);
if (result.ok) {
  console.log("Result:", result.value);  // TS knows: number
} else {
  console.log("Error:", result.error);   // TS knows: string
}

// This is how Rust handles errors. No exceptions, no try/catch —
// just explicit success or failure. Very secure and predictable.


// ===========================
// GENERIC CLASSES
// ===========================

// A type-safe stack (Last In, First Out):
class Stack<T> {
  private items: T[] = [];

  push(item: T): void {
    this.items.push(item);
  }

  pop(): T | undefined {
    return this.items.pop();
  }

  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }
}

const numberStack = new Stack<number>();
numberStack.push(1);
numberStack.push(2);
numberStack.push(3);
console.log("Popped:", numberStack.pop());  // 3 — TypeScript knows it's number | undefined

const stringStack = new Stack<string>();
stringStack.push("hello");
// stringStack.push(42);  // ❌ Error: number is not string


// ===========================
// DEFAULT GENERIC TYPES
// ===========================

// You can provide a default type, like default function parameters.

interface PaginatedResponse<T, M = Record<string, never>> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
  metadata: M;  // Defaults to empty object type
}

// Without specifying M:
type UserList = PaginatedResponse<{ name: string }>;

// With custom metadata:
type ProductList = PaginatedResponse<
  { name: string; price: number },
  { currency: string; exchangeRate: number }
>;


// ===========================
// GENERIC UTILITY PATTERN: Builder
// ===========================

// Generics enable powerful builder patterns that maintain type safety.

class QueryBuilder<T> {
  private conditions: string[] = [];
  private selectedFields: string[] = [];
  private orderByField: string | null = null;
  private limitCount: number | null = null;

  select(...fields: (keyof T & string)[]): this {
    this.selectedFields = fields;
    return this;
  }

  where(field: keyof T & string, operator: "=" | ">" | "<" | "!=" | "LIKE", value: unknown): this {
    this.conditions.push(`${field} ${operator} '${value}'`);
    return this;
  }

  orderBy(field: keyof T & string, direction: "ASC" | "DESC" = "ASC"): this {
    this.orderByField = `${field} ${direction}`;
    return this;
  }

  limit(count: number): this {
    this.limitCount = count;
    return this;
  }

  build(): string {
    const fields = this.selectedFields.length > 0
      ? this.selectedFields.join(", ")
      : "*";
    let query = `SELECT ${fields} FROM table`;
    if (this.conditions.length > 0) {
      query += ` WHERE ${this.conditions.join(" AND ")}`;
    }
    if (this.orderByField) {
      query += ` ORDER BY ${this.orderByField}`;
    }
    if (this.limitCount) {
      query += ` LIMIT ${this.limitCount}`;
    }
    return query;
  }
}

interface UserTable {
  id: number;
  name: string;
  email: string;
  age: number;
  isActive: boolean;
}

const query = new QueryBuilder<UserTable>()
  .select("name", "email")
  .where("age", ">", 18)
  .where("isActive", "=", true)
  .orderBy("name", "ASC")
  .limit(10)
  .build();

console.log("\nGenerated query:", query);
// "SELECT name, email FROM table WHERE age > '18' AND isActive = 'true' ORDER BY name ASC LIMIT 10"

// The key: you can ONLY use valid column names. Typos are caught at compile time.
// new QueryBuilder<UserTable>().where("nmae", "=", "test");  // ❌ Error: "nmae" is not a key


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 2.2: Generics ===\n");

console.log("first([1,2,3]):", first([1, 2, 3]));
console.log("first(['a','b']):", first(["a", "b"]));
console.log("pair('name', 42):", pair("name", 42));
console.log("");

console.log("getLength('hello'):", getLength("hello"));
console.log("getProperty(user, 'name'):", getProperty(user, "name"));
console.log("");

console.log("divide(10, 3):", divide(10, 3));
console.log("divide(10, 0):", divide(10, 0));
console.log("");

console.log("Stack demo:");
console.log("  numberStack.size:", numberStack.size);
console.log("  numberStack.peek():", numberStack.peek());

console.log("\n✅ Generics demonstrated successfully.");
