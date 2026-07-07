// ============================================================
//  LESSON 3.1 — Utility Types: TypeScript's Power Tools
// ============================================================
//
//  ANALOGY: Utility types are like Photoshop filters for types.
//  You have a base image (your type), and you apply filters:
//  - Blur it (Partial — make everything optional)
//  - Sharpen it (Required — make everything required)
//  - Crop it (Pick — keep only some fields)
//  - Mask it (Omit — hide some fields)
//
//  These are built into TypeScript. Learn them and you'll
//  read 80% of production TypeScript codebases fluently.
// ============================================================


// Base type we'll transform with utility types:
interface User {
  id: string;
  name: string;
  email: string;
  age: number;
  role: "admin" | "editor" | "viewer";
  avatar?: string;
  bio?: string;
}


// ===========================
// Partial<T> — Make all properties optional
// ===========================

// Use case: Update functions where you only change SOME fields.

type UpdateUserPayload = Partial<User>;
// Equivalent to:
// {
//   id?: string;
//   name?: string;
//   email?: string;
//   age?: number;
//   role?: "admin" | "editor" | "viewer";
//   avatar?: string;
//   bio?: string;
// }

function updateUser(id: string, updates: Partial<User>): User {
  const existingUser: User = {
    id,
    name: "Rohit",
    email: "rohit@example.com",
    age: 25,
    role: "admin",
  };
  return { ...existingUser, ...updates };
}

// Only update what you need:
const updated = updateUser("usr_001", { name: "Rohit Kumar", age: 26 });
console.log("Updated:", updated);


// ===========================
// Required<T> — Make all properties required
// ===========================

// The opposite of Partial. Forces every field to be present.
type CompleteUser = Required<User>;
// Now avatar and bio are REQUIRED, not optional.

// Use case: Validation — after processing, ensure ALL fields exist.
function validateUser(input: Partial<User>): input is Required<User> {
  return !!(
    input.id &&
    input.name &&
    input.email &&
    input.age !== undefined &&
    input.role &&
    input.avatar &&
    input.bio
  );
}


// ===========================
// Pick<T, K> — Keep only specific properties
// ===========================

// Extract a subset of properties from a type.
type UserPreview = Pick<User, "id" | "name" | "avatar">;
// { id: string; name: string; avatar?: string }

// Use case: API responses that return less data than the full model.
function getUserPreview(user: User): UserPreview {
  return {
    id: user.id,
    name: user.name,
    avatar: user.avatar,
  };
}

// Use case: Form data that only includes editable fields.
type UserEditForm = Pick<User, "name" | "email" | "bio" | "avatar">;


// ===========================
// Omit<T, K> — Remove specific properties
// ===========================

// The opposite of Pick — everything EXCEPT these fields.
type CreateUserInput = Omit<User, "id">;
// Everything from User except 'id' (which the server generates).

// Use case: Separating "what the client sends" from "what the DB stores."
function createUser(input: CreateUserInput): User {
  return {
    ...input,
    id: `usr_${Date.now()}`,  // Server generates the ID
  };
}


// ===========================
// Record<K, V> — Define a type with dynamic keys
// ===========================

// Creates an object type where all keys are of type K and values are type V.

// Simple dictionary:
type Permissions = Record<string, boolean>;
const userPermissions: Permissions = {
  canRead: true,
  canWrite: true,
  canDelete: false,
};

// Typed keys (much safer):
type RolePermissions = Record<User["role"], string[]>;
const rolePerms: RolePermissions = {
  admin: ["read", "write", "delete", "manage-users"],
  editor: ["read", "write"],
  viewer: ["read"],
};

// Use case: Lookup tables, caches, enum-to-value mappings.
type HttpStatusMessages = Record<200 | 400 | 404 | 500, string>;
const statusMessages: HttpStatusMessages = {
  200: "OK",
  400: "Bad Request",
  404: "Not Found",
  500: "Internal Server Error",
};


// ===========================
// Exclude<T, U> and Extract<T, U>
// ===========================

// Work on UNION types (not object properties — that's Pick/Omit).

type AllEvents = "click" | "scroll" | "keypress" | "mousemove" | "resize";

// Exclude: Remove specific members from a union
type NonMouseEvents = Exclude<AllEvents, "click" | "mousemove">;
// "scroll" | "keypress" | "resize"

// Extract: Keep only specific members
type MouseEvents = Extract<AllEvents, "click" | "mousemove" | "focus">;
// "click" | "mousemove"  (focus is not in AllEvents, so it's excluded)

// Use case: Creating subsets of allowed values.
type WritableRole = Exclude<User["role"], "viewer">;
// "admin" | "editor"


// ===========================
// ReturnType<T> and Parameters<T>
// ===========================

// Extract the return type or parameter types from a function.

function fetchUser(id: string, includeProfile: boolean) {
  return {
    id,
    name: "Rohit",
    profile: includeProfile ? { bio: "Hello" } : null,
  };
}

type FetchUserReturn = ReturnType<typeof fetchUser>;
// { id: string; name: string; profile: { bio: string } | null }

type FetchUserParams = Parameters<typeof fetchUser>;
// [id: string, includeProfile: boolean]

// Use case: When you need to type variables that hold the result of a function
// you don't control (library functions, API responses).


// ===========================
// NonNullable<T>
// ===========================

// Removes null and undefined from a type.
type MaybeString = string | null | undefined;
type DefiniteString = NonNullable<MaybeString>;  // string

// Use case: After you've validated that a value exists.
function processName(name: MaybeString): void {
  if (name != null) {
    const safeName: NonNullable<typeof name> = name;
    console.log(safeName.toUpperCase());
  }
}


// ===========================
// Readonly<T> and ReadonlyArray<T>
// ===========================

type ImmutableUser = Readonly<User>;
// All properties are now readonly — cannot be reassigned.

const frozenConfig: Readonly<{ host: string; port: number }> = {
  host: "localhost",
  port: 3000,
};
// frozenConfig.host = "production";  // ❌ Error: readonly

// ReadonlyArray — prevents push, pop, splice, etc.
const immutableList: ReadonlyArray<number> = [1, 2, 3];
// immutableList.push(4);  // ❌ Error: push doesn't exist


// ===========================
// COMBINING UTILITY TYPES (The Real Power)
// ===========================

// Utility types COMPOSE. This is where TypeScript gets beautiful.

// A PATCH endpoint payload: some fields optional, ID required, no role changes
type PatchUserPayload = Pick<User, "id"> & Partial<Omit<User, "id" | "role">>;
// { id: string } & { name?: string; email?: string; age?: number; avatar?: string; bio?: string }

// A public API response: no sensitive fields, all required fields
type PublicUser = Required<Omit<User, "email" | "age">>;
// { id: string; name: string; role: "admin" | "editor" | "viewer"; avatar: string; bio: string }

// A form state: fields + validation errors for each field
type FormState<T> = {
  values: Partial<T>;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isValid: boolean;
  isSubmitting: boolean;
};

type UserForm = FormState<User>;
const userForm: UserForm = {
  values: { name: "Rohit", email: "rohit@example.com" },
  errors: { email: "Invalid email format" },
  touched: { name: true, email: true },
  isValid: false,
  isSubmitting: false,
};


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 3.1: Utility Types ===\n");

console.log("Updated user:", JSON.stringify(updated, null, 2));
console.log("");
console.log("User preview:", getUserPreview({
  id: "usr_001", name: "Rohit", email: "rohit@example.com",
  age: 25, role: "admin", avatar: "https://example.com/avatar.jpg"
}));
console.log("");
console.log("Role permissions:", rolePerms);
console.log("");
console.log("Status messages:", statusMessages);
console.log("");
console.log("Form state:", JSON.stringify(userForm, null, 2));

console.log("\n✅ Utility types demonstrated successfully.");
