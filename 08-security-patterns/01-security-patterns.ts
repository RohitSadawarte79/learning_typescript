// ============================================================
//  LESSON 8.1 — Security Patterns in TypeScript
// ============================================================
//
//  TypeScript's type system can PREVENT security vulnerabilities
//  that are common in JavaScript. This lesson covers patterns
//  for building SECURE systems.
//
//  Key insight: Security is about MAKING ILLEGAL STATES
//  UNREPRESENTABLE. If bad data can't exist in your types,
//  it can't cause security bugs.
// ============================================================


// ===========================
// 1. INPUT VALIDATION WITH BRANDED TYPES
// ===========================

// The #1 source of security bugs: trusting unvalidated input.
// Branded types make it IMPOSSIBLE to use unvalidated data.

// Create distinct types for validated vs raw data:
type Brand<T, B extends string> = T & { readonly __brand: B };

type RawInput = string;
type SanitizedString = Brand<string, "Sanitized">;
type ValidatedEmail = Brand<string, "ValidatedEmail">;
type HashedPassword = Brand<string, "HashedPassword">;
type SafeHtml = Brand<string, "SafeHtml">;
type SqlSafeString = Brand<string, "SqlSafe">;

// Validation functions — the ONLY way to create branded types:

function sanitize(input: string): SanitizedString {
  // Remove control characters, trim, limit length
  const cleaned = input
    .replace(/[\x00-\x1f\x7f]/g, "")  // Remove control chars
    .trim()
    .slice(0, 10000);  // Prevent memory bombs
  return cleaned as SanitizedString;
}

function validateEmail(input: SanitizedString): ValidatedEmail {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(input)) {
    throw new Error("Invalid email format");
  }
  return input.toLowerCase() as ValidatedEmail;
}

function hashPassword(raw: SanitizedString): HashedPassword {
  // In real code: use bcrypt, argon2, or scrypt
  // NEVER store raw passwords
  if (raw.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }
  return `hashed_${raw}_${Date.now()}` as HashedPassword;
}

function escapeHtml(input: string): SafeHtml {
  const escaped = input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
  return escaped as SafeHtml;
}

function escapeSql(input: string): SqlSafeString {
  // In real code: ALWAYS use parameterized queries instead
  // This is for educational purposes only
  const escaped = input.replace(/'/g, "''");
  return escaped as SqlSafeString;
}

// Now your functions REQUIRE validated types:
function sendWelcomeEmail(to: ValidatedEmail, name: SanitizedString): void {
  console.log(`Sending welcome email to ${to}: Hello, ${name}!`);
}

function storeUser(email: ValidatedEmail, password: HashedPassword): void {
  console.log(`Storing user: ${email} with password: ${password}`);
}

function renderComment(html: SafeHtml): void {
  console.log(`Rendering: ${html}`);
}

// ❌ Can't bypass validation:
// sendWelcomeEmail("raw@string.com", "name");  // Error: string is not ValidatedEmail
// storeUser(email, "plaintext");                // Error: string is not HashedPassword

// ✅ Must go through validation:
const sanitizedName = sanitize("  Rohit  ");
const validEmail = validateEmail(sanitize("Rohit@Example.COM"));
const hashedPw = hashPassword(sanitize("MySecurePassword123"));

sendWelcomeEmail(validEmail, sanitizedName);
storeUser(validEmail, hashedPw);


// ===========================
// 2. PERMISSION-BASED ACCESS CONTROL
// ===========================

// Use the type system to enforce authorization rules AT COMPILE TIME.

// Define permissions as a const object:
const PERMISSIONS = {
  "users:read": "users:read",
  "users:write": "users:write",
  "users:delete": "users:delete",
  "posts:read": "posts:read",
  "posts:write": "posts:write",
  "posts:delete": "posts:delete",
  "admin:manage": "admin:manage",
} as const;

type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// Role definitions with specific permissions:
const ROLES = {
  admin: [
    "users:read", "users:write", "users:delete",
    "posts:read", "posts:write", "posts:delete",
    "admin:manage",
  ] as const,
  editor: [
    "users:read",
    "posts:read", "posts:write",
  ] as const,
  viewer: [
    "users:read",
    "posts:read",
  ] as const,
} as const satisfies Record<string, readonly Permission[]>;

type Role = keyof typeof ROLES;

// User with typed permissions:
interface AuthenticatedUser {
  id: string;
  name: string;
  role: Role;
  permissions: readonly Permission[];
}

// Permission checker:
function hasPermission(user: AuthenticatedUser, required: Permission): boolean {
  return user.permissions.includes(required);
}

// Guard function that narrows the type:
function requirePermission(user: AuthenticatedUser, permission: Permission): void {
  if (!hasPermission(user, permission)) {
    throw new Error(`User '${user.name}' lacks permission: ${permission}`);
  }
}

// Usage in handlers:
function deleteUser(actor: AuthenticatedUser, targetId: string): void {
  requirePermission(actor, "users:delete");  // Throws if unauthorized
  console.log(`User ${actor.name} deleted user ${targetId}`);
}


// ===========================
// 3. PREVENTING SQL INJECTION WITH TYPES
// ===========================

// The type system can enforce parameterized queries.

interface SqlQuery {
  text: string;
  values: unknown[];
}

// A tagged template function that creates safe SQL:
function sql(strings: TemplateStringsArray, ...values: unknown[]): SqlQuery {
  // The strings are the literal SQL parts (safe)
  // The values are user inputs (potentially dangerous)
  // By separating them, we ALWAYS use parameterized queries

  let text = "";
  strings.forEach((str, i) => {
    text += str;
    if (i < values.length) {
      text += `$${i + 1}`;  // Parameterized placeholder
    }
  });

  return { text, values };
}

// Usage:
const userId = "usr_001";  // Could come from user input
const minAge = 18;         // Could come from user input

const query = sql`
  SELECT * FROM users
  WHERE id = ${userId}
  AND age >= ${minAge}
  AND active = ${true}
`;

console.log("Safe query:", query);
// { text: "SELECT * FROM users WHERE id = $1 AND age >= $2 AND active = $3",
//   values: ["usr_001", 18, true] }

// The user input NEVER touches the SQL string directly.
// Even if userId was "'; DROP TABLE users; --", it would be
// treated as a VALUE, not as SQL code.


// ===========================
// 4. IMMUTABLE CONFIGURATION
// ===========================

// Security-critical configuration should be immutable
// to prevent runtime tampering.

interface SecurityConfig {
  readonly cors: {
    readonly allowedOrigins: readonly string[];
    readonly allowedMethods: readonly string[];
    readonly maxAge: number;
  };
  readonly rateLimit: {
    readonly windowMs: number;
    readonly maxRequests: number;
  };
  readonly jwt: {
    readonly secret: string;  // In real code: from env variable
    readonly expiresIn: string;
    readonly algorithm: "HS256" | "RS256";
  };
  readonly headers: {
    readonly csp: string;
    readonly hsts: string;
    readonly xFrameOptions: string;
  };
}

function createSecurityConfig(): Readonly<SecurityConfig> {
  return Object.freeze({
    cors: Object.freeze({
      allowedOrigins: Object.freeze(["https://myapp.com", "https://admin.myapp.com"]),
      allowedMethods: Object.freeze(["GET", "POST", "PUT", "DELETE"]),
      maxAge: 86400,
    }),
    rateLimit: Object.freeze({
      windowMs: 15 * 60 * 1000,  // 15 minutes
      maxRequests: 100,
    }),
    jwt: Object.freeze({
      secret: process.env["JWT_SECRET"] ?? "CHANGE-ME-IN-PRODUCTION",
      expiresIn: "1h",
      algorithm: "RS256" as const,
    }),
    headers: Object.freeze({
      csp: "default-src 'self'; script-src 'self'",
      hsts: "max-age=31536000; includeSubDomains",
      xFrameOptions: "DENY",
    }),
  });
}

const securityConfig = createSecurityConfig();
// securityConfig.rateLimit.maxRequests = 999999;  // ❌ Error: readonly
// securityConfig.cors.allowedOrigins.push("http://evil.com");  // ❌ Error: readonly array


// ===========================
// 5. TYPE-SAFE EVENT LOGGING FOR AUDIT TRAILS
// ===========================

// Security-critical systems need audit logs.
// Make the event schema type-safe so nothing gets missed.

interface AuditEvent {
  timestamp: Date;
  actor: {
    id: string;
    ip: string;
    userAgent: string;
  };
}

interface LoginEvent extends AuditEvent {
  type: "LOGIN";
  success: boolean;
  method: "password" | "sso" | "mfa";
}

interface DataAccessEvent extends AuditEvent {
  type: "DATA_ACCESS";
  resource: string;
  action: "read" | "write" | "delete";
  recordId: string;
}

interface PermissionChangeEvent extends AuditEvent {
  type: "PERMISSION_CHANGE";
  targetUserId: string;
  oldRole: Role;
  newRole: Role;
  reason: string;
}

type SecurityEvent = LoginEvent | DataAccessEvent | PermissionChangeEvent;

// Type-safe audit logger:
class AuditLogger {
  private events: SecurityEvent[] = [];

  log(event: SecurityEvent): void {
    this.events.push(event);
    console.log(`[AUDIT] ${event.type} by ${event.actor.id} at ${event.timestamp.toISOString()}`);
  }

  getEvents(type?: SecurityEvent["type"]): SecurityEvent[] {
    if (type) {
      return this.events.filter(e => e.type === type);
    }
    return [...this.events];  // Return copy to prevent mutation
  }
}

const auditLogger = new AuditLogger();

auditLogger.log({
  type: "LOGIN",
  timestamp: new Date(),
  actor: { id: "usr_001", ip: "192.168.1.1", userAgent: "Chrome/120" },
  success: true,
  method: "mfa",
});

auditLogger.log({
  type: "DATA_ACCESS",
  timestamp: new Date(),
  actor: { id: "usr_001", ip: "192.168.1.1", userAgent: "Chrome/120" },
  resource: "users",
  action: "read",
  recordId: "usr_042",
});


// ===========================
// 6. SAFE PARSING WITH TYPE NARROWING
// ===========================

// When receiving data from external sources (APIs, files, user input),
// NEVER trust the types. Always validate.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

interface UserPayload {
  name: string;
  email: string;
  age: number;
}

function parseUserPayload(raw: unknown): UserPayload {
  if (!isRecord(raw)) {
    throw new Error("Expected an object");
  }

  const name = raw["name"];
  const email = raw["email"];
  const age = raw["age"];

  if (!isString(name) || name.length === 0 || name.length > 100) {
    throw new Error("name must be a non-empty string (max 100 chars)");
  }

  if (!isString(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("email must be a valid email address");
  }

  if (!isNumber(age) || age < 0 || age > 150) {
    throw new Error("age must be a number between 0 and 150");
  }

  return { name, email, age };  // TypeScript knows these are the right types!
}


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 8.1: Security Patterns ===\n");

console.log("1. Branded types:");
sendWelcomeEmail(validEmail, sanitizedName);
storeUser(validEmail, hashedPw);
renderComment(escapeHtml('<script>alert("XSS")</script>'));
console.log("");

console.log("2. SQL injection prevention:");
console.log("   Query:", query.text);
console.log("   Values:", query.values);
console.log("");

console.log("3. Permission check:");
const admin: AuthenticatedUser = {
  id: "usr_001",
  name: "Rohit",
  role: "admin",
  permissions: [...ROLES.admin],
};
deleteUser(admin, "usr_042");

const viewer: AuthenticatedUser = {
  id: "usr_002",
  name: "Alice",
  role: "viewer",
  permissions: [...ROLES.viewer],
};
try {
  deleteUser(viewer, "usr_042");
} catch (e) {
  console.log("Blocked:", e instanceof Error ? e.message : String(e));
}
console.log("");

console.log("4. Audit log:");
console.log("   Login events:", auditLogger.getEvents("LOGIN").length);
console.log("   Data access events:", auditLogger.getEvents("DATA_ACCESS").length);
console.log("");

console.log("5. Safe parsing:");
console.log("   Valid:", parseUserPayload({ name: "Rohit", email: "r@test.com", age: 25 }));
try {
  parseUserPayload({ name: "", email: "bad", age: -5 });
} catch (e) {
  console.log("   Invalid:", e instanceof Error ? e.message : String(e));
}

console.log("\n✅ Security patterns demonstrated successfully.");
