// ============================================================
//  LESSON 7.1 — Async TypeScript & Type-Safe API Design
// ============================================================
//
//  Real applications are asynchronous: API calls, database
//  queries, file operations. TypeScript makes async code
//  type-safe, preventing entire categories of bugs that
//  plague JavaScript codebases.
// ============================================================


// ===========================
// PROMISES WITH TYPES
// ===========================

// A Promise<T> resolves with a value of type T.

function fetchUser(id: string): Promise<{ name: string; email: string }> {
  // Simulated API call
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === "unknown") {
        reject(new Error("User not found"));
      } else {
        resolve({ name: "Rohit", email: "rohit@example.com" });
      }
    }, 100);
  });
}

// async/await — the modern way:
async function displayUser(id: string): Promise<void> {
  try {
    const user = await fetchUser(id);
    console.log(`User: ${user.name} (${user.email})`);
  } catch (error) {
    console.log("Error:", error instanceof Error ? error.message : String(error));
  }
}


// ===========================
// TYPE-SAFE API CLIENT
// ===========================

// Define your API contract as types:

interface ApiEndpoints {
  "/users": {
    GET: { response: User[]; query: { page?: number; limit?: number } };
    POST: { response: User; body: CreateUserInput };
  };
  "/users/:id": {
    GET: { response: User; params: { id: string } };
    PUT: { response: User; params: { id: string }; body: Partial<User> };
    DELETE: { response: void; params: { id: string } };
  };
  "/posts": {
    GET: { response: Post[]; query: { authorId?: string } };
    POST: { response: Post; body: CreatePostInput };
  };
}

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
}

interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
}

type CreateUserInput = Omit<User, "id">;
type CreatePostInput = Omit<Post, "id">;

// Type-safe fetch wrapper:
type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

class TypeSafeApiClient {
  constructor(private baseUrl: string) {}

  async get<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.json() as Promise<T>;
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.json() as Promise<T>;
  }
}

// Usage (conceptual — won't run without a real server):
// const api = new TypeSafeApiClient("https://api.example.com");
// const users = await api.get<User[]>("/users");
// const newUser = await api.post<User>("/users", { name: "Alice", email: "alice@test.com", role: "user" });


// ===========================
// ASYNC PATTERNS FOR CONCURRENT OPERATIONS
// ===========================

// --- Promise.all — Run in parallel, fail if ANY fails ---
async function loadDashboard(userId: string): Promise<{
  user: { name: string };
  posts: { title: string }[];
  notifications: number;
}> {
  const [user, posts, notifications] = await Promise.all([
    fetchUserData(userId),
    fetchUserPosts(userId),
    fetchNotificationCount(userId),
  ]);
  // TypeScript correctly infers the type of each destructured variable!
  return { user, posts, notifications };
}

// --- Promise.allSettled — Run in parallel, never fails ---
async function loadDashboardSafe(userId: string): Promise<void> {
  const results = await Promise.allSettled([
    fetchUserData(userId),
    fetchUserPosts(userId),
    fetchNotificationCount(userId),
  ]);

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      console.log(`Request ${index} succeeded:`, result.value);
    } else {
      console.log(`Request ${index} failed:`, result.reason);
    }
  });
}

// Helper functions:
async function fetchUserData(id: string): Promise<{ name: string }> {
  return { name: "Rohit" };
}

async function fetchUserPosts(id: string): Promise<{ title: string }[]> {
  return [{ title: "Hello World" }, { title: "TypeScript Tips" }];
}

async function fetchNotificationCount(id: string): Promise<number> {
  return 5;
}


// ===========================
// RETRY PATTERN WITH TYPES
// ===========================

interface RetryOptions {
  maxRetries: number;
  delayMs: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: unknown) => boolean;
}

async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  let lastError: unknown;
  let delay = options.delayMs;

  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (options.shouldRetry && !options.shouldRetry(error)) {
        throw error;  // Don't retry this type of error
      }

      if (attempt < options.maxRetries) {
        console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= options.backoffMultiplier ?? 2;
      }
    }
  }

  throw lastError;
}

// Usage:
async function fetchWithRetry(): Promise<{ data: string }> {
  return withRetry(
    () => fetchUserData("usr_001").then(user => ({ data: user.name })),
    {
      maxRetries: 3,
      delayMs: 1000,
      backoffMultiplier: 2,
      shouldRetry: (error) => {
        // Only retry network errors, not 4xx errors
        if (error instanceof Error && error.message.includes("404")) {
          return false;
        }
        return true;
      },
    },
  );
}


// ===========================
// ASYNC GENERATORS (Advanced)
// ===========================

// Process large datasets without loading everything into memory.

async function* paginate<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; hasMore: boolean }>,
): AsyncGenerator<T[], void, undefined> {
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const result = await fetchPage(page);
    yield result.items;
    hasMore = result.hasMore;
    page++;
  }
}

// Usage:
async function processAllUsers(): Promise<void> {
  const pages = paginate<User>(async (page) => ({
    items: [{ id: `${page}`, name: `User ${page}`, email: `user${page}@test.com`, role: "user" as const }],
    hasMore: page < 3,
  }));

  for await (const users of pages) {
    console.log(`Processing batch of ${users.length} users`);
    // Process each batch without holding all users in memory
  }
}


// ===========================
// MIDDLEWARE PATTERN (Express-style)
// ===========================

// Type-safe middleware chain:

interface Context {
  userId?: string;
  startTime: number;
  headers: Record<string, string>;
}

type Middleware = (ctx: Context, next: () => Promise<void>) => Promise<void>;

function compose(middlewares: Middleware[]): Middleware {
  return async (ctx, next) => {
    let index = -1;

    async function dispatch(i: number): Promise<void> {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;

      const fn = i < middlewares.length ? middlewares[i] : next;
      if (fn) {
        await fn(ctx, () => dispatch(i + 1));
      }
    }

    await dispatch(0);
  };
}

// Middleware examples:
const timing: Middleware = async (ctx, next) => {
  ctx.startTime = Date.now();
  await next();
  console.log(`Request took ${Date.now() - ctx.startTime}ms`);
};

const auth: Middleware = async (ctx, next) => {
  const token = ctx.headers["authorization"];
  if (!token) {
    throw new Error("Unauthorized");
  }
  ctx.userId = "usr_001";  // Would decode JWT in real code
  await next();
};

const logging: Middleware = async (ctx, next) => {
  console.log(`[${ctx.userId ?? "anonymous"}] Request started`);
  await next();
  console.log(`[${ctx.userId ?? "anonymous"}] Request completed`);
};


// ===========================
// RUN THIS FILE
// ===========================

async function main() {
  console.log("\n=== Lesson 7.1: Async TypeScript ===\n");

  await displayUser("usr_001");
  await displayUser("unknown");
  console.log("");

  const dashboard = await loadDashboard("usr_001");
  console.log("Dashboard:", dashboard);
  console.log("");

  await processAllUsers();
  console.log("");

  // Run middleware chain:
  const handler = compose([timing, logging]);
  const ctx: Context = { startTime: 0, headers: {} };
  try {
    await handler(ctx, async () => {
      console.log("Handler executed");
    });
  } catch (e) {
    // OK — no auth header
  }

  console.log("\n✅ Async patterns demonstrated successfully.");
}

main().catch(console.error);
