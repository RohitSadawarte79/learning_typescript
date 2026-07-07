// ============================================================
//  LESSON 3.2 — Mapped Types and Conditional Types
// ============================================================
//
//  These are TypeScript's "metaprogramming" features.
//  They let you CREATE NEW TYPES from existing types
//  using logic — like programming, but for types.
//
//  ANALOGY: If utility types are Photoshop filters,
//  mapped/conditional types are writing your OWN filters.
// ============================================================


// ===========================
// MAPPED TYPES
// ===========================

// A mapped type iterates over the keys of a type
// and creates a new type with transformed properties.

// This is literally how Partial<T> is implemented:
type MyPartial<T> = {
  [K in keyof T]?: T[K];
};

// And Readonly<T>:
type MyReadonly<T> = {
  readonly [K in keyof T]: T[K];
};

// Let's understand the syntax:
// [K in keyof T]  →  "for each key K in type T"
// T[K]            →  "the type of property K in T"
// ?               →  "make it optional"
// readonly        →  "make it readonly"

interface Product {
  id: string;
  name: string;
  price: number;
  inStock: boolean;
}

// Custom mapped type: Make all properties nullable
type Nullable<T> = {
  [K in keyof T]: T[K] | null;
};

type NullableProduct = Nullable<Product>;
// { id: string | null; name: string | null; price: number | null; inStock: boolean | null }

// Custom mapped type: Wrap every property in a getter function
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};

type ProductGetters = Getters<Product>;
// { getId: () => string; getName: () => string; getPrice: () => number; getInStock: () => boolean }

// Custom mapped type: Create event handlers for each property
type EventHandlers<T> = {
  [K in keyof T as `on${Capitalize<string & K>}Change`]: (newValue: T[K], oldValue: T[K]) => void;
};

type ProductEvents = EventHandlers<Product>;
// { onIdChange: (newValue: string, oldValue: string) => void; ... }


// ===========================
// KEY REMAPPING (as clause)
// ===========================

// The 'as' clause in mapped types lets you transform key names.

// Remove readonly:
type Mutable<T> = {
  -readonly [K in keyof T]: T[K];
};

// Remove optional:
type Concrete<T> = {
  [K in keyof T]-?: T[K];
};

// Filter keys by value type:
type OnlyStrings<T> = {
  [K in keyof T as T[K] extends string ? K : never]: T[K];
};

type ProductStrings = OnlyStrings<Product>;
// { id: string; name: string }  — only string properties kept!

type OnlyFunctions<T> = {
  [K in keyof T as T[K] extends (...args: unknown[]) => unknown ? K : never]: T[K];
};


// ===========================
// CONDITIONAL TYPES
// ===========================

// Syntax:  A extends B ? TrueType : FalseType
// "If A is assignable to B, use TrueType, otherwise use FalseType"

// Basic conditional:
type IsString<T> = T extends string ? true : false;

type Test1 = IsString<string>;  // true
type Test2 = IsString<number>;  // false
type Test3 = IsString<"hello">; // true (literal "hello" extends string)

// Practical: Extract the element type from an array
type ElementType<T> = T extends (infer E)[] ? E : T;

type A = ElementType<string[]>;    // string
type B = ElementType<number[]>;    // number
type C = ElementType<string>;      // string (not an array, returns T itself)

// The 'infer' keyword: "Figure out what type goes here"
// T extends (infer E)[] means:
// "If T is an array of something, call that something E"

// --- Practical: Unwrap promises ---
type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

type D = UnwrapPromise<Promise<string>>;  // string
type E = UnwrapPromise<Promise<number>>;  // number
type F = UnwrapPromise<string>;           // string (not a promise, returns T)

// --- Deeply unwrap nested promises ---
type DeepUnwrap<T> = T extends Promise<infer U> ? DeepUnwrap<U> : T;

type G = DeepUnwrap<Promise<Promise<Promise<number>>>>;  // number


// ===========================
// DISTRIBUTIVE CONDITIONAL TYPES
// ===========================

// When T is a union, conditional types distribute over each member.

type ToArray<T> = T extends unknown ? T[] : never;

type H = ToArray<string | number>;  // string[] | number[]
// NOT (string | number)[] — it distributes!

// To prevent distribution, wrap in brackets:
type ToArrayNonDist<T> = [T] extends [unknown] ? T[] : never;
type I = ToArrayNonDist<string | number>;  // (string | number)[]


// ===========================
// TEMPLATE LITERAL TYPES
// ===========================

// TypeScript can manipulate STRING types at the type level!

type Greeting = `Hello, ${string}`;
const g1: Greeting = "Hello, world";  // ✅
const g2: Greeting = "Hello, Rohit";  // ✅
// const g3: Greeting = "Hi, world";  // ❌ Error: doesn't match pattern

// Combine with unions for powerful patterns:
type CssProperty = "margin" | "padding";
type CssSide = "top" | "right" | "bottom" | "left";
type CssClass = `${CssProperty}-${CssSide}`;
// "margin-top" | "margin-right" | "margin-bottom" | "margin-left" |
// "padding-top" | "padding-right" | "padding-bottom" | "padding-left"

// Real-world: Type-safe event system
type EventName = "click" | "hover" | "focus";
type EventHandler = `on${Capitalize<EventName>}`;
// "onClick" | "onHover" | "onFocus"

// Built-in string manipulation types:
type Upper = Uppercase<"hello">;      // "HELLO"
type Lower = Lowercase<"HELLO">;      // "hello"
type Cap = Capitalize<"hello">;       // "Hello"
type Uncap = Uncapitalize<"Hello">;   // "hello"


// ===========================
// REAL-WORLD PATTERN: Type-Safe Event Emitter
// ===========================

// This combines generics, mapped types, and template literals.

type EventMap = {
  userCreated: { id: string; name: string };
  userDeleted: { id: string; reason: string };
  orderPlaced: { orderId: string; total: number };
};

// Type-safe event emitter using mapped types:
class TypedEventEmitter<Events extends Record<string, unknown>> {
  private handlers: {
    [K in keyof Events]?: ((data: Events[K]) => void)[];
  } = {};

  on<K extends keyof Events>(
    event: K,
    handler: (data: Events[K]) => void
  ): void {
    const eventHandlers = this.handlers[event];
    if (!eventHandlers) {
      this.handlers[event] = [handler];
    } else {
      eventHandlers.push(handler);
    }
  }

  emit<K extends keyof Events>(event: K, data: Events[K]): void {
    const eventHandlers = this.handlers[event];
    if (eventHandlers) {
      eventHandlers.forEach(handler => handler(data));
    }
  }
}

const emitter = new TypedEventEmitter<EventMap>();

// ✅ TypeScript knows the data shape for each event:
emitter.on("userCreated", (data) => {
  console.log(`User created: ${data.name} (${data.id})`);
});

emitter.on("orderPlaced", (data) => {
  console.log(`Order ${data.orderId}: $${data.total}`);
});

// ❌ These would be compile errors:
// emitter.on("userCreated", (data) => console.log(data.total));  // 'total' doesn't exist
// emitter.emit("unknownEvent", {});  // 'unknownEvent' is not a valid event


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 3.2: Mapped Types & Conditional Types ===\n");

console.log("Template literal types:");
console.log("  CssClass example: 'margin-top' matches the type");
console.log("  EventHandler: 'onClick' matches the type");
console.log("");

console.log("Type-safe event emitter:");
emitter.emit("userCreated", { id: "usr_001", name: "Rohit" });
emitter.emit("orderPlaced", { orderId: "ord_001", total: 99.99 });

console.log("\n✅ Mapped types and conditional types demonstrated successfully.");
