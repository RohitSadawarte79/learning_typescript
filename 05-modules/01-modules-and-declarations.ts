// ============================================================
//  LESSON 5.1 — Modules, Imports, and Declaration Files
// ============================================================
//
//  In real projects, code is split across many files.
//  TypeScript's module system controls:
//  - What each file EXPORTS (makes available to others)
//  - What each file IMPORTS (uses from others)
//  - Type declarations for libraries without built-in types
//
//  This lesson shows how production codebases organize code.
// ============================================================


// ===========================
// NAMED EXPORTS
// ===========================

// Each file is a module. You choose what to export.

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type UserRole = "admin" | "editor" | "viewer";

export function createUser(name: string, email: string, role: UserRole): User {
  return {
    id: `usr_${Date.now()}`,
    name,
    email,
    role,
  };
}

export const MAX_USERS = 1000;

// Things NOT exported are private to this file:
const SECRET_KEY = "super-secret";  // Not exported — invisible outside this file

function hashPassword(password: string): string {
  // Private helper — not exported
  return `hashed_${password}`;  // Simplified for demo
}


// ===========================
// TYPE-ONLY EXPORTS AND IMPORTS
// ===========================

// When you only need the TYPE (not the runtime value),
// use 'export type' and 'import type'.
// This is ERASED at runtime — zero bundle size impact.

export type CreateUserInput = {
  name: string;
  email: string;
  role: UserRole;
};

// In another file, you'd import it as:
// import type { CreateUserInput } from './05-modules';
//
// This is a best practice because:
// 1. It makes clear this import is ONLY for type checking
// 2. It can't accidentally be used as a runtime value
// 3. Bundlers can more aggressively tree-shake


// ===========================
// DEFAULT EXPORTS (Use Sparingly)
// ===========================

// Each file can have ONE default export.
// Convention: Only use for the "main" thing a file provides.

// export default class ApiClient { ... }

// Importing default export:
// import ApiClient from './api-client';
// import WhateverNameIWant from './api-client';  // Can rename!

// ⚠️ BEST PRACTICE: Prefer named exports over default exports.
// Reasons:
// 1. Named exports are easier to refactor (rename refactoring works)
// 2. Named exports are auto-importable by IDEs
// 3. Named exports prevent accidental renaming
// 4. The TypeScript team recommends named exports


// ===========================
// RE-EXPORTS (Barrel Files)
// ===========================

// A barrel file re-exports from multiple modules through a single entry point.
// Common pattern: src/models/index.ts

// export { User, createUser } from './user';
// export { Product, createProduct } from './product';
// export { Order, createOrder } from './order';
// export type { CreateUserInput } from './user';

// Then consumers import from the barrel:
// import { User, Product, Order } from './models';
// Instead of:
// import { User } from './models/user';
// import { Product } from './models/product';
// import { Order } from './models/order';


// ===========================
// DECLARATION FILES (.d.ts)
// ===========================

// Declaration files describe the types for JavaScript code
// that doesn't have TypeScript types built in.

// When you install @types/lodash, you're installing a .d.ts file
// that tells TypeScript what lodash functions accept and return.

// Example: Writing a declaration for a hypothetical JS library

// my-library.d.ts would contain:
// declare module 'my-library' {
//   export function processData(input: string): ProcessedData;
//   export interface ProcessedData {
//     result: string;
//     confidence: number;
//     metadata: Record<string, unknown>;
//   }
// }

// After this declaration, you can:
// import { processData } from 'my-library';
// const data = processData("hello");  // TypeScript knows the return type!


// ===========================
// AMBIENT DECLARATIONS (declare)
// ===========================

// 'declare' tells TypeScript "trust me, this exists at runtime"
// without providing an implementation.

// Global variables (e.g., injected by a build tool):
declare const API_URL: string;
declare const BUILD_VERSION: string;

// Global functions:
declare function gtag(command: string, ...args: unknown[]): void;

// These won't generate any JavaScript — they're purely for type checking.
// The actual values must exist at runtime (e.g., injected by webpack/vite).


// ===========================
// NAMESPACE (Legacy — Understand, Don't Use)
// ===========================

// Namespaces were TypeScript's module system BEFORE ES modules existed.
// You'll see them in older codebases and library type definitions.

namespace Validation {
  export interface StringValidator {
    isValid(s: string): boolean;
  }

  export class EmailValidator implements StringValidator {
    isValid(s: string): boolean {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
    }
  }
}

// Using namespace:
const emailValidator = new Validation.EmailValidator();
console.log("Is valid email:", emailValidator.isValid("test@example.com"));

// ⚠️ Modern TypeScript: Use ES modules (import/export) instead.
// Namespaces are only needed for:
// 1. Augmenting global type definitions
// 2. Working with very old TypeScript libraries


// ===========================
// MODULE RESOLUTION STRATEGIES
// ===========================

// TypeScript needs to find the file that an import refers to.
// tsconfig.json's "moduleResolution" controls this.

// "NodeNext" (recommended for Node.js):
//   - Follows Node.js's ESM resolution algorithm
//   - Requires file extensions in relative imports
//   - import { foo } from './utils.js';  // Note: .js even for .ts files!

// "bundler" (recommended for web apps with bundlers like Vite/webpack):
//   - More relaxed resolution
//   - No file extensions needed
//   - import { foo } from './utils';


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 5.1: Modules & Declarations ===\n");

const user = createUser("Rohit", "rohit@example.com", "admin");
console.log("Created user:", user);
console.log("MAX_USERS:", MAX_USERS);
console.log("");
console.log("Email validation:", emailValidator.isValid("test@example.com"));
console.log("Email validation:", emailValidator.isValid("not-an-email"));

console.log("\n✅ Modules and declarations demonstrated successfully.");
