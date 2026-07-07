// ============================================================
//  LESSON 9.1 — Reading Other People's TypeScript Code
// ============================================================
//
//  Understanding foreign code is a critical skill.
//  This lesson teaches you to read REAL patterns you'll
//  encounter in production codebases, open-source libraries,
//  and other developers' code.
//
//  For each pattern, we show:
//  1. The code as you'd see it in the wild
//  2. A line-by-line breakdown of what it means
//  3. Why it was written that way
// ============================================================


// ===========================
// PATTERN 1: Conditional types with infer
// ===========================

// You'll see this in library type definitions:
type UnpackPromise<T> = T extends Promise<infer U> ? U : T;
type UnpackArray<T> = T extends (infer U)[] ? U : T;
type UnpackFunction<T> = T extends (...args: unknown[]) => infer R ? R : T;

// HOW TO READ IT:
// "If T matches the pattern Promise<something>, extract that something.
//  Otherwise, just return T unchanged."
//
// Think of 'infer U' as a "capture group" in regex.
// The pattern matches, and U captures the inner type.

type Test1 = UnpackPromise<Promise<string>>;    // string
type Test2 = UnpackArray<number[]>;             // number
type Test3 = UnpackFunction<(x: string) => boolean>;  // boolean


// ===========================
// PATTERN 2: Recursive conditional types
// ===========================

// Libraries like Zod and tRPC use deep type manipulation:
type DeepPartial<T> = T extends object
  ? { [K in keyof T]?: DeepPartial<T[K]> }
  : T;

// HOW TO READ IT:
// 1. "Is T an object? (not a primitive)"
// 2. If yes: "For each key K in T, make it optional (?),
//    and recursively make its value DeepPartial too"
// 3. If no (it's a primitive): "Just return T as-is"

interface Config {
  server: {
    host: string;
    port: number;
    ssl: {
      enabled: boolean;
      cert: string;
    };
  };
  database: {
    url: string;
  };
}

type PartialConfig = DeepPartial<Config>;
// {
//   server?: {
//     host?: string;
//     port?: number;
//     ssl?: {
//       enabled?: boolean;
//       cert?: string;
//     };
//   };
//   database?: {
//     url?: string;
//   };
// }


// ===========================
// PATTERN 3: Overloaded function signatures
// ===========================

// Common in libraries like Express, React, and jQuery:

function createElement(tag: "div"): HTMLDivElement;
function createElement(tag: "span"): HTMLSpanElement;
function createElement(tag: "input"): HTMLInputElement;
function createElement(tag: string): HTMLElement;
function createElement(tag: string): HTMLElement {
  // This is the IMPLEMENTATION signature — callers don't see it
  return {} as HTMLElement;  // Simplified
}

// HOW TO READ IT:
// The first three lines are "overload signatures" — they describe
// the different ways you can call the function.
// The last function is the implementation.
// TypeScript picks the MOST SPECIFIC overload that matches.

const div = createElement("div");     // TypeScript knows: HTMLDivElement
const input = createElement("input"); // TypeScript knows: HTMLInputElement
const other = createElement("section"); // TypeScript knows: HTMLElement


// ===========================
// PATTERN 4: Generic constraints with extends
// ===========================

// You'll see complex constraints in middleware, ORMs, and state managers:

type EntityWithId = { id: string | number };

interface Repository<T extends EntityWithId> {
  findById(id: T["id"]): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(item: Omit<T, "id">): Promise<T>;
  update(id: T["id"], updates: Partial<Omit<T, "id">>): Promise<T>;
  delete(id: T["id"]): Promise<void>;
}

// HOW TO READ IT:
// <T extends EntityWithId>
//   "T can be ANY type, as long as it has an 'id' property
//    that is string or number"
//
// T["id"]
//   "The TYPE of the 'id' property in T"
//   If T is { id: number; name: string }, then T["id"] is number.
//
// Omit<T, "id">
//   "T without its 'id' property" — used for create() because
//   the server generates the ID.
//
// Partial<Omit<T, "id">>
//   "An object with some (or none) of T's properties, excluding id"
//   Used for update() because you only change some fields.


// ===========================
// PATTERN 5: Declaration merging
// ===========================

// Libraries extend built-in types through declaration merging:

// This is how Express adds 'user' to the Request type:
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
      };
    }
  }
}

// HOW TO READ IT:
// 'declare global' — "I'm adding to the GLOBAL type namespace"
// The interface merges with Express's existing Request interface
// Now req.user is available in all Express route handlers


// ===========================
// PATTERN 6: Discriminated unions with exhaustive switch
// ===========================

// Redux, state machines, and event systems use this pattern:

type Action =
  | { type: "LOGIN_REQUEST"; username: string }
  | { type: "LOGIN_SUCCESS"; user: { id: string; name: string }; token: string }
  | { type: "LOGIN_FAILURE"; error: string }
  | { type: "LOGOUT" };

interface AppState {
  user: { id: string; name: string } | null;
  token: string | null;
  loading: boolean;
  error: string | null;
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "LOGIN_REQUEST":
      return { ...state, loading: true, error: null };
    case "LOGIN_SUCCESS":
      return {
        ...state,
        loading: false,
        user: action.user,      // TS knows: { id: string; name: string }
        token: action.token,    // TS knows: string
      };
    case "LOGIN_FAILURE":
      return { ...state, loading: false, error: action.error };
    case "LOGOUT":
      return { ...state, user: null, token: null };
    default: {
      const _exhaustive: never = action;
      return state;
    }
  }
}

// HOW TO READ IT:
// 1. 'type' is the "discriminant" — it tells TypeScript which variant we have
// 2. In each case, TypeScript narrows to the specific variant
// 3. The default case uses 'never' to ensure ALL actions are handled
// 4. If you add a new action type, TypeScript errors until you handle it


// ===========================
// PATTERN 7: Mapped types with key remapping
// ===========================

// Common in API SDKs and form libraries:

type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};

type Setters<T> = {
  [K in keyof T as `set${Capitalize<string & K>}`]: (value: T[K]) => void;
};

interface UserData {
  name: string;
  email: string;
  age: number;
}

type UserGetters = Getters<UserData>;
// { getName: () => string; getEmail: () => string; getAge: () => number }

type UserSetters = Setters<UserData>;
// { setName: (value: string) => void; setEmail: (value: string) => void; setAge: (value: number) => void }

// HOW TO READ IT:
// [K in keyof T]  →  "for each key K of type T"
// as `get${Capitalize<string & K>}`  →  "rename the key to 'get' + capitalized name"
// () => T[K]  →  "the value is a function returning the original property type"


// ===========================
// PATTERN 8: Intersection types for mixins
// ===========================

// Common in React (Higher Order Components), class mixins, and plugins:

type Constructor<T = object> = new (...args: unknown[]) => T;

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt = new Date();
    updatedAt = new Date();

    touch() {
      this.updatedAt = new Date();
    }
  };
}

function SoftDeletable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    deletedAt: Date | null = null;
    isDeleted = false;

    softDelete() {
      this.deletedAt = new Date();
      this.isDeleted = true;
    }
  };
}

// Compose mixins:
class BaseModel {
  id: string;
  constructor(id: string) {
    this.id = id;
  }
}

const EnhancedModel = SoftDeletable(Timestamped(BaseModel));
const model = new EnhancedModel("model_001");
model.touch();
model.softDelete();

// HOW TO READ IT:
// Constructor<T> — a function that creates instances of T
// <TBase extends Constructor> — "TBase must be a constructor function"
// The function returns a NEW class that extends the Base class
// Each mixin adds capabilities (timestamps, soft delete)
// Composing them: SoftDeletable(Timestamped(Base)) applies both


// ===========================
// PATTERN 9: 'satisfies' keyword (TS 4.9+)
// ===========================

// Validates a value matches a type WITHOUT widening it:

const palette = {
  red: [255, 0, 0],
  green: "#00ff00",
  blue: [0, 0, 255],
} satisfies Record<string, string | number[]>;

// Without 'satisfies': palette.red would be string | number[] (widened)
// With 'satisfies': palette.red is number[] (preserved!)

const redChannel = palette.red[0];  // number ✅ (without satisfies, this would need narrowing)

// HOW TO READ IT:
// "This value must match Record<string, string | number[]>,
//  but KEEP the specific types of each property."


// ===========================
// PATTERN 10: Type predicates in filter
// ===========================

// This one trips people up in code reviews:
const mixed: (string | null | undefined)[] = ["hello", null, "world", undefined, "foo"];

// ❌ filter(Boolean) doesn't narrow the type:
const badResult = mixed.filter(Boolean);  // Still (string | null | undefined)[]

// ✅ Type predicate narrows correctly:
function isDefined<T>(value: T | null | undefined): value is T {
  return value != null;
}

const goodResult = mixed.filter(isDefined);  // string[] ✅

// HOW TO READ IT:
// The return type `value is T` is a "type predicate"
// When the function returns true, TypeScript narrows the input type
// So filter(isDefined) produces a properly narrowed array


// ===========================
// CHEAT SHEET: Reading TS Type Syntax
// ===========================

// T extends U ? X : Y      → Conditional type (if T assignable to U, then X, else Y)
// T extends U              → Generic constraint (T must be assignable to U)
// infer R                  → "Capture this type into variable R"
// keyof T                  → Union of all keys of T ("name" | "age" | "email")
// T[K]                     → Look up the type of property K in T
// [K in keyof T]           → Iterate over all keys of T
// as `prefix${K}`          → Rename the key during iteration
// Capitalize<S>            → Uppercase the first letter of string type S
// readonly                 → Can't be reassigned
// -readonly                → Remove readonly
// ?                        → Optional property
// -?                       → Remove optional (make required)
// T & U                    → Intersection: has ALL properties of T AND U
// T | U                    → Union: is either T OR U
// never                    → Impossible type (no value can have this type)
// unknown                  → Any value, but MUST be narrowed before use
// typeof x                 → The TYPE of the runtime value x
// x is T                   → Type predicate (function returns boolean, narrows type)
// asserts x is T           → Assertion function (throws if not T, narrows after)
// satisfies T              → Validate type WITHOUT widening


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 9.1: Reading Other People's Code ===\n");

console.log("1. Conditional types:");
console.log("   UnpackPromise<Promise<string>> → string");
console.log("   UnpackArray<number[]> → number");
console.log("");

console.log("2. createElement overloads:");
console.log("   createElement('div') → HTMLDivElement");
console.log("   createElement('input') → HTMLInputElement");
console.log("");

console.log("3. Discriminated union reducer:");
const initialState: AppState = { user: null, token: null, loading: false, error: null };
const afterLogin = reducer(initialState, { type: "LOGIN_REQUEST", username: "Rohit" });
console.log("   After LOGIN_REQUEST:", afterLogin);
const afterSuccess = reducer(afterLogin, {
  type: "LOGIN_SUCCESS",
  user: { id: "usr_001", name: "Rohit" },
  token: "jwt_token_123",
});
console.log("   After LOGIN_SUCCESS:", afterSuccess);
console.log("");

console.log("4. Mixin pattern:");
console.log("   model.id:", model.id);
console.log("   model.isDeleted:", model.isDeleted);
console.log("");

console.log("5. Filter with type predicates:");
console.log("   Input:", mixed);
console.log("   Filtered:", goodResult);

console.log("\n✅ Code reading patterns demonstrated successfully.");
