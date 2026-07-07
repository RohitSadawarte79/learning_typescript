// ============================================================
//  CAPSTONE PROJECT — Type-Safe Task Manager
// ============================================================
//
//  This project combines EVERYTHING from the course:
//  ✅ Branded types for validation
//  ✅ Discriminated unions for state
//  ✅ Generics for reusable data structures
//  ✅ Result type for error handling
//  ✅ Readonly/immutable data
//  ✅ Exhaustive switch statements
//  ✅ Interface composition
//  ✅ Type guards
//  ✅ Utility types (Pick, Omit, Partial)
//  ✅ Async patterns
//
//  Run it: npx tsx 10-capstone/task-manager.ts
// ============================================================

import * as readline from "readline";


// ===========================
// BRANDED TYPES
// ===========================

type Brand<T, B extends string> = T & { readonly __brand: B };
type TaskId = Brand<string, "TaskId">;
type SanitizedString = Brand<string, "Sanitized">;

let taskCounter = 0;
function generateTaskId(): TaskId {
  taskCounter++;
  return `task_${taskCounter.toString().padStart(4, "0")}` as TaskId;
}

function sanitize(input: string): SanitizedString {
  return input.trim().replace(/[\x00-\x1f\x7f]/g, "").slice(0, 500) as SanitizedString;
}


// ===========================
// DOMAIN TYPES
// ===========================

type Priority = "low" | "medium" | "high" | "critical";
type TaskStatus = "todo" | "in-progress" | "done" | "cancelled";

interface Task {
  readonly id: TaskId;
  title: SanitizedString;
  description: SanitizedString;
  priority: Priority;
  status: TaskStatus;
  tags: readonly string[];
  readonly createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

type CreateTaskInput = {
  title: string;
  description?: string;
  priority?: Priority;
  tags?: string[];
};

type UpdateTaskInput = Partial<Pick<Task, "title" | "description" | "priority" | "tags">>;


// ===========================
// RESULT TYPE
// ===========================

type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

function fail<E>(error: E): Result<never, E> {
  return { ok: false, error };
}


// ===========================
// COMMAND SYSTEM (Discriminated Union)
// ===========================

type Command =
  | { type: "add"; title: string; priority?: Priority }
  | { type: "list"; filter?: TaskStatus; sortBy?: "priority" | "date" }
  | { type: "complete"; id: string }
  | { type: "update"; id: string; field: string; value: string }
  | { type: "delete"; id: string }
  | { type: "search"; query: string }
  | { type: "stats" }
  | { type: "help" }
  | { type: "quit" };


// ===========================
// TASK STORE (Generic Repository Pattern)
// ===========================

class TaskStore {
  private tasks: Map<TaskId, Task> = new Map();

  create(input: CreateTaskInput): Result<Task> {
    if (!input.title || input.title.trim().length === 0) {
      return fail("Task title cannot be empty");
    }

    const task: Task = {
      id: generateTaskId(),
      title: sanitize(input.title),
      description: sanitize(input.description ?? ""),
      priority: input.priority ?? "medium",
      status: "todo",
      tags: Object.freeze(input.tags?.map(t => t.trim().toLowerCase()) ?? []),
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    };

    this.tasks.set(task.id, task);
    return ok(task);
  }

  findById(id: string): Result<Task> {
    // Find by exact ID or partial match
    for (const [taskId, task] of this.tasks) {
      if (taskId === id || taskId.endsWith(id)) {
        return ok(task);
      }
    }
    return fail(`Task '${id}' not found`);
  }

  findAll(filter?: TaskStatus): Task[] {
    const tasks = Array.from(this.tasks.values());
    if (filter) {
      return tasks.filter(t => t.status === filter);
    }
    return tasks;
  }

  update(id: string, updates: UpdateTaskInput): Result<Task> {
    const result = this.findById(id);
    if (!result.ok) return result;

    const task = result.value;
    const updated: Task = {
      ...task,
      ...(updates.title !== undefined ? { title: sanitize(updates.title as string) } : {}),
      ...(updates.description !== undefined ? { description: sanitize(updates.description as string) } : {}),
      ...(updates.priority !== undefined ? { priority: updates.priority } : {}),
      ...(updates.tags !== undefined ? { tags: Object.freeze(updates.tags.map(String)) } : {}),
      updatedAt: new Date(),
    };

    this.tasks.set(task.id, updated);
    return ok(updated);
  }

  complete(id: string): Result<Task> {
    const result = this.findById(id);
    if (!result.ok) return result;

    const task = result.value;
    if (task.status === "done") {
      return fail("Task is already completed");
    }
    if (task.status === "cancelled") {
      return fail("Cannot complete a cancelled task");
    }

    const completed: Task = {
      ...task,
      status: "done",
      completedAt: new Date(),
      updatedAt: new Date(),
    };

    this.tasks.set(task.id, completed);
    return ok(completed);
  }

  delete(id: string): Result<Task> {
    const result = this.findById(id);
    if (!result.ok) return result;

    this.tasks.delete(result.value.id);
    return ok(result.value);
  }

  search(query: string): Task[] {
    const lowerQuery = query.toLowerCase();
    return this.findAll().filter(task =>
      (task.title as string).toLowerCase().includes(lowerQuery) ||
      (task.description as string).toLowerCase().includes(lowerQuery) ||
      task.tags.some(tag => tag.includes(lowerQuery))
    );
  }

  getStats(): {
    total: number;
    todo: number;
    inProgress: number;
    done: number;
    cancelled: number;
    byPriority: Record<Priority, number>;
  } {
    const tasks = this.findAll();
    return {
      total: tasks.length,
      todo: tasks.filter(t => t.status === "todo").length,
      inProgress: tasks.filter(t => t.status === "in-progress").length,
      done: tasks.filter(t => t.status === "done").length,
      cancelled: tasks.filter(t => t.status === "cancelled").length,
      byPriority: {
        low: tasks.filter(t => t.priority === "low").length,
        medium: tasks.filter(t => t.priority === "medium").length,
        high: tasks.filter(t => t.priority === "high").length,
        critical: tasks.filter(t => t.priority === "critical").length,
      },
    };
  }
}


// ===========================
// COMMAND PARSER
// ===========================

function parseCommand(input: string): Result<Command> {
  const parts = input.trim().split(/\s+/);
  const cmd = parts[0]?.toLowerCase();

  switch (cmd) {
    case "add": {
      const rest = input.slice(input.indexOf(parts[1] ?? "") );
      const priorityMatch = rest.match(/--priority\s+(low|medium|high|critical)/);
      const title = rest.replace(/--priority\s+\S+/, "").trim();
      if (!title) return fail("Usage: add <title> [--priority low|medium|high|critical]");
      return ok({
        type: "add",
        title,
        priority: priorityMatch?.[1] as Priority | undefined,
      });
    }

    case "list": {
      const filter = parts[1] as TaskStatus | undefined;
      if (filter && !["todo", "in-progress", "done", "cancelled"].includes(filter)) {
        return fail("Usage: list [todo|in-progress|done|cancelled]");
      }
      return ok({ type: "list", filter });
    }

    case "complete":
    case "done": {
      const id = parts[1];
      if (!id) return fail("Usage: complete <task-id>");
      return ok({ type: "complete", id });
    }

    case "update": {
      const id = parts[1];
      const field = parts[2];
      const value = parts.slice(3).join(" ");
      if (!id || !field || !value) {
        return fail("Usage: update <task-id> <field> <value>");
      }
      return ok({ type: "update", id, field, value });
    }

    case "delete":
    case "rm": {
      const id = parts[1];
      if (!id) return fail("Usage: delete <task-id>");
      return ok({ type: "delete", id });
    }

    case "search":
    case "find": {
      const query = parts.slice(1).join(" ");
      if (!query) return fail("Usage: search <query>");
      return ok({ type: "search", query });
    }

    case "stats":
      return ok({ type: "stats" });

    case "help":
    case "?":
      return ok({ type: "help" });

    case "quit":
    case "exit":
    case "q":
      return ok({ type: "quit" });

    default:
      return fail(`Unknown command: '${cmd}'. Type 'help' for available commands.`);
  }
}


// ===========================
// DISPLAY HELPERS
// ===========================

const PRIORITY_COLORS: Record<Priority, string> = {
  low: "⬜",
  medium: "🟨",
  high: "🟧",
  critical: "🟥",
};

const STATUS_ICONS: Record<TaskStatus, string> = {
  "todo": "⬜",
  "in-progress": "🔄",
  "done": "✅",
  "cancelled": "❌",
};

function formatTask(task: Task): string {
  const icon = STATUS_ICONS[task.status];
  const priority = PRIORITY_COLORS[task.priority];
  const tags = task.tags.length > 0 ? ` [${task.tags.join(", ")}]` : "";
  const age = getTimeAgo(task.createdAt);
  return `  ${icon} ${task.id} | ${priority} ${task.priority.padEnd(8)} | ${task.title}${tags} (${age})`;
}

function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function printHelp(): void {
  console.log(`
╔══════════════════════════════════════════════════╗
║          📋 Task Manager — Commands              ║
╠══════════════════════════════════════════════════╣
║  add <title> [--priority low|medium|high|critical]║
║  list [todo|in-progress|done|cancelled]           ║
║  complete <task-id>                               ║
║  update <task-id> <field> <value>                 ║
║  delete <task-id>                                 ║
║  search <query>                                   ║
║  stats                                            ║
║  help                                             ║
║  quit                                             ║
╚══════════════════════════════════════════════════╝
  `);
}


// ===========================
// COMMAND EXECUTOR (Exhaustive Switch)
// ===========================

function executeCommand(store: TaskStore, command: Command): boolean {
  switch (command.type) {
    case "add": {
      const result = store.create({ title: command.title, priority: command.priority });
      if (result.ok) {
        console.log(`\n  ✅ Created: ${result.value.title} (${result.value.id})\n`);
      } else {
        console.log(`\n  ❌ Error: ${result.error}\n`);
      }
      return true;
    }

    case "list": {
      const tasks = store.findAll(command.filter);
      if (tasks.length === 0) {
        console.log("\n  📭 No tasks found.\n");
      } else {
        console.log(`\n  📋 Tasks${command.filter ? ` (${command.filter})` : ""}: ${tasks.length}\n`);
        tasks.forEach(task => console.log(formatTask(task)));
        console.log();
      }
      return true;
    }

    case "complete": {
      const result = store.complete(command.id);
      if (result.ok) {
        console.log(`\n  ✅ Completed: ${result.value.title}\n`);
      } else {
        console.log(`\n  ❌ ${result.error}\n`);
      }
      return true;
    }

    case "update": {
      const updates: Record<string, string> = { [command.field]: command.value };
      const result = store.update(command.id, updates as unknown as UpdateTaskInput);
      if (result.ok) {
        console.log(`\n  ✅ Updated: ${result.value.title}\n`);
      } else {
        console.log(`\n  ❌ ${result.error}\n`);
      }
      return true;
    }

    case "delete": {
      const result = store.delete(command.id);
      if (result.ok) {
        console.log(`\n  🗑️  Deleted: ${result.value.title}\n`);
      } else {
        console.log(`\n  ❌ ${result.error}\n`);
      }
      return true;
    }

    case "search": {
      const results = store.search(command.query);
      if (results.length === 0) {
        console.log(`\n  🔍 No tasks matching "${command.query}".\n`);
      } else {
        console.log(`\n  🔍 Found ${results.length} task(s):\n`);
        results.forEach(task => console.log(formatTask(task)));
        console.log();
      }
      return true;
    }

    case "stats": {
      const stats = store.getStats();
      console.log(`
  📊 Task Statistics
  ──────────────────
  Total:       ${stats.total}
  Todo:        ${stats.todo}
  In Progress: ${stats.inProgress}
  Done:        ${stats.done}
  Cancelled:   ${stats.cancelled}

  By Priority:
  ⬜ Low:      ${stats.byPriority.low}
  🟨 Medium:   ${stats.byPriority.medium}
  🟧 High:     ${stats.byPriority.high}
  🟥 Critical: ${stats.byPriority.critical}
      `);
      return true;
    }

    case "help": {
      printHelp();
      return true;
    }

    case "quit": {
      console.log("\n  👋 Goodbye!\n");
      return false;  // Signal to stop the loop
    }

    default: {
      // Exhaustive check — if a new command type is added,
      // TypeScript will error here until it's handled.
      const _exhaustive: never = command;
      console.log(`Unhandled command: ${JSON.stringify(_exhaustive)}`);
      return true;
    }
  }
}


// ===========================
// MAIN — Interactive CLI Loop
// ===========================

async function main(): Promise<void> {
  const store = new TaskStore();

  // Seed with sample tasks:
  store.create({ title: "Learn TypeScript basics", priority: "high", tags: ["learning"] });
  store.create({ title: "Build a REST API", priority: "medium", tags: ["project", "backend"] });
  store.create({ title: "Write unit tests", priority: "high", tags: ["testing"] });
  store.create({ title: "Deploy to production", priority: "critical", tags: ["devops"] });
  store.create({ title: "Update documentation", priority: "low", tags: ["docs"] });

  console.log(`
╔══════════════════════════════════════════════════╗
║       📋 TypeScript Task Manager v1.0            ║
║       Type 'help' for available commands         ║
╚══════════════════════════════════════════════════╝
  `);

  // Show initial tasks:
  executeCommand(store, { type: "list" });

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = (): Promise<string> =>
    new Promise(resolve => rl.question("  > ", resolve));

  let running = true;
  while (running) {
    const input = await prompt();
    if (!input.trim()) continue;

    const parseResult = parseCommand(input);
    if (!parseResult.ok) {
      console.log(`\n  ❌ ${parseResult.error}\n`);
      continue;
    }

    running = executeCommand(store, parseResult.value);
  }

  rl.close();
}

main().catch(console.error);
