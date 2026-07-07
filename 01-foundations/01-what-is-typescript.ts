// ============================================================
//  LESSON 1.1 — What Is TypeScript and Why It Exists
// ============================================================
//
//  ANALOGY: Imagine JavaScript is writing a letter in pencil.
//  You can scribble anything, erase, change — total freedom.
//  But when you mail it, the post office can't read your
//  handwriting and delivers it to the wrong address.
//
//  TypeScript is writing with a template and spell-checker.
//  You still write YOUR words, but the template catches errors
//  BEFORE you mail the letter. The post office (runtime) never
//  sees the template — it only sees the clean, correct letter.
//
//  KEY INSIGHT: TypeScript is NOT a different language that
//  replaces JavaScript. It IS JavaScript — with a safety net
//  that disappears at runtime. Every valid JS is valid TS.
// ============================================================

// --- THE PROBLEM TypeScript SOLVES ---

// In JavaScript, this function looks fine:
function addPricesJS(a: any, b: any) {
  return a + b;
}

// But what happens when someone calls it wrong?
const result1 = addPricesJS("10", 20);  // Returns "1020" (string concat!!)
const result2 = addPricesJS(null, 5);   // Returns 5 (null coerced to 0)
const result3 = addPricesJS({}, []);    // Returns "[object Object]" 😱

// In a banking app, this bug could cost millions.
// JavaScript won't warn you. It'll happily do the wrong thing.

// --- THE TypeScript SOLUTION ---

// TypeScript catches this AT WRITE TIME, before your code ever runs:
function addPrices(a: number, b: number): number {
  return a + b;
}




// ✅ This works:
const correctResult = addPrices(10, 20); // 30

// ❌ These would show red squiggly lines IN YOUR EDITOR:
// const bad1 = addPrices("10", 20);   // Error: string is not number
// const bad2 = addPrices(null, 5);    // Error: null is not number
// const bad3 = addPrices({}, []);     // Error: object is not number

// You see the bug BEFORE running code. Before deploying. Before users find it.


// --- WHY THIS MATTERS FOR COMPLEX SYSTEMS ---

// 1. SECURITY: Types prevent entire classes of vulnerabilities
//    - SQL injection from unvalidated string inputs
//    - Type confusion attacks
//    - Prototype pollution from untyped objects

// 2. READING OTHER PEOPLE'S CODE: Types are documentation that never lies
//    - Function signatures tell you exactly what goes in and comes out
//    - Interfaces describe the shape of complex data structures
//    - You can understand a codebase without running it

// 3. REFACTORING: Change a type, and the compiler shows EVERY place that breaks
//    - Rename a field? TS finds all 847 usages instantly
//    - Remove a property? TS shows all code that still references it


// --- HOW TypeScript WORKS (The Compilation Pipeline) ---
//
//  your_code.ts  →  TypeScript Compiler (tsc)  →  your_code.js
//  (with types)     (checks types, strips them)   (pure JavaScript)
//
//  The browser/Node.js NEVER sees TypeScript.
//  Types exist only at "compile time" — they're erased completely.
//  This is called "type erasure."
//
//  Think of it like scaffolding on a building:
//  Essential during construction. Removed when the building is done.
//  The building stands on its own. The scaffolding made it correct.


// --- RUNNING THIS FILE ---
//
// You can run any .ts file in this course with:
//   npx tsx <filename>.ts
//
// Example:
//   npx tsx 01-foundations/01-what-is-typescript.ts
//
// tsx runs TypeScript directly without a separate compile step.
// In production, you'd compile with `npx tsc` first.

console.log("=== Lesson 1.1: What Is TypeScript ===");
console.log("");
console.log("addPrices(10, 20) =", addPrices(10, 20));
console.log("addPricesJS('10', 20) =", addPricesJS("10", 20), "← Bug! String concatenation, not addition");
console.log("");
console.log("✅ TypeScript caught the type errors at compile time.");
console.log("   In a real project, you'd never ship the buggy version.");
