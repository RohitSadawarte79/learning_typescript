// ============================================================
//  LESSON 4.1 — Classes, OOP, and Design Patterns in TypeScript
// ============================================================
//
//  TypeScript's class system adds type safety to JavaScript's
//  prototype-based inheritance. This lesson covers:
//  - Access modifiers (public, private, protected)
//  - Abstract classes
//  - Implementing interfaces
//  - Design patterns that make code maintainable
// ============================================================


// ===========================
// BASIC CLASS WITH TYPES
// ===========================

class BankAccount {
  // Access modifiers control visibility:
  // public    → accessible from anywhere (default)
  // private   → only accessible inside this class
  // protected → accessible in this class AND subclasses
  // readonly  → can't be changed after initialization

  public readonly accountId: string;
  private balance: number;
  protected owner: string;

  constructor(accountId: string, owner: string, initialBalance: number) {
    this.accountId = accountId;
    this.owner = owner;
    this.balance = initialBalance;
  }

  // Shorthand: TypeScript lets you declare AND initialize in the constructor:
  // constructor(
  //   public readonly accountId: string,
  //   protected owner: string,
  //   private balance: number,
  // ) {}
  // ↑ This does the SAME thing as the long form above. Very common in production code.

  // Public methods — the API surface
  deposit(amount: number): void {
    this.validateAmount(amount);
    this.balance += amount;
    console.log(`Deposited $${amount}. New balance: $${this.balance}`);
  }

  withdraw(amount: number): void {
    this.validateAmount(amount);
    if (amount > this.balance) {
      throw new Error("Insufficient funds");
    }
    this.balance -= amount;
    console.log(`Withdrew $${amount}. New balance: $${this.balance}`);
  }

  getBalance(): number {
    return this.balance;
  }

  // Private method — internal implementation detail
  private validateAmount(amount: number): void {
    if (amount <= 0) {
      throw new Error("Amount must be positive");
    }
    if (!Number.isFinite(amount)) {
      throw new Error("Amount must be a finite number");
    }
  }
}

const account = new BankAccount("ACC001", "Rohit", 1000);
account.deposit(500);
account.withdraw(200);
// account.balance;           // ❌ Error: private
// account.validateAmount(5); // ❌ Error: private


// ===========================
// INHERITANCE
// ===========================

class SavingsAccount extends BankAccount {
  private interestRate: number;

  constructor(accountId: string, owner: string, balance: number, interestRate: number) {
    super(accountId, owner, balance);  // Call parent constructor
    this.interestRate = interestRate;
  }

  applyInterest(): void {
    const interest = this.getBalance() * this.interestRate;
    this.deposit(interest);
    // this.balance += interest;  // ❌ Error: private (even in subclass!)
    // this.owner;                // ✅ OK: protected (accessible in subclass)
    console.log(`Applied ${this.interestRate * 100}% interest: $${interest.toFixed(2)}`);
  }
}


// ===========================
// ABSTRACT CLASSES
// ===========================

// Abstract classes CANNOT be instantiated directly.
// They define a contract that subclasses MUST implement.
// Think of them as "template classes."

abstract class Shape {
  abstract area(): number;           // Subclass MUST implement
  abstract perimeter(): number;      // Subclass MUST implement

  // Concrete method — shared by all shapes
  describe(): string {
    return `Shape with area ${this.area().toFixed(2)} and perimeter ${this.perimeter().toFixed(2)}`;
  }
}

class Circle extends Shape {
  constructor(private radius: number) {
    super();
  }

  area(): number {
    return Math.PI * this.radius ** 2;
  }

  perimeter(): number {
    return 2 * Math.PI * this.radius;
  }
}

class Rectangle extends Shape {
  constructor(private width: number, private height: number) {
    super();
  }

  area(): number {
    return this.width * this.height;
  }

  perimeter(): number {
    return 2 * (this.width + this.height);
  }
}

// const shape = new Shape();  // ❌ Error: Cannot instantiate abstract class
const circle = new Circle(5);
const rect = new Rectangle(4, 6);
console.log(circle.describe());  // "Shape with area 78.54 and perimeter 31.42"
console.log(rect.describe());    // "Shape with area 24.00 and perimeter 20.00"


// ===========================
// IMPLEMENTING INTERFACES
// ===========================

// Interfaces define contracts. Classes that implement them
// MUST provide all required methods and properties.

interface Serializable {
  serialize(): string;
  deserialize(data: string): void;
}

interface Identifiable {
  getId(): string;
}

interface Cacheable {
  getCacheKey(): string;
  getTTL(): number;  // Time-to-live in seconds
}

// A class can implement MULTIPLE interfaces:
class UserProfile implements Serializable, Identifiable, Cacheable {
  constructor(
    private id: string,
    public name: string,
    public email: string,
  ) {}

  serialize(): string {
    return JSON.stringify({ id: this.id, name: this.name, email: this.email });
  }

  deserialize(data: string): void {
    const parsed = JSON.parse(data) as { id: string; name: string; email: string };
    // In real code, validate parsed data before using it
    this.name = parsed.name;
    this.email = parsed.email;
  }

  getId(): string {
    return this.id;
  }

  getCacheKey(): string {
    return `user:${this.id}`;
  }

  getTTL(): number {
    return 3600;  // Cache for 1 hour
  }
}


// ===========================
// STATIC MEMBERS
// ===========================

class IdGenerator {
  private static counter = 0;
  private static readonly PREFIX = "ID";

  // Static methods belong to the CLASS, not instances
  static generate(): string {
    IdGenerator.counter++;
    return `${IdGenerator.PREFIX}_${IdGenerator.counter.toString().padStart(6, "0")}`;
  }

  static reset(): void {
    IdGenerator.counter = 0;
  }
}

// No 'new' needed — call on the class directly:
console.log(IdGenerator.generate());  // "ID_000001"
console.log(IdGenerator.generate());  // "ID_000002"
console.log(IdGenerator.generate());  // "ID_000003"


// ===========================
// DESIGN PATTERN: Singleton
// ===========================

// Ensure only ONE instance of a class exists.
// Used for database connections, loggers, config managers.

class Logger {
  private static instance: Logger | null = null;
  private logs: string[] = [];

  // Private constructor prevents 'new Logger()'
  private constructor(private context: string) {}

  static getInstance(context: string = "App"): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(context);
    }
    return Logger.instance;
  }

  log(message: string): void {
    const entry = `[${this.context}] ${new Date().toISOString()} — ${message}`;
    this.logs.push(entry);
    console.log(entry);
  }

  getLogs(): readonly string[] {
    return this.logs;
  }
}

const logger1 = Logger.getInstance("API");
const logger2 = Logger.getInstance("DB");
console.log(logger1 === logger2);  // true — same instance!


// ===========================
// DESIGN PATTERN: Repository (Data Access)
// ===========================

// Abstracts data storage behind an interface.
// You can swap implementations (database, file, API) without changing business logic.

interface Repository<T extends { id: string }> {
  findById(id: string): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(item: Omit<T, "id">): Promise<T>;
  update(id: string, updates: Partial<T>): Promise<T | null>;
  delete(id: string): Promise<boolean>;
}

interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

// In-memory implementation (for testing/prototyping):
class InMemoryTaskRepository implements Repository<Task> {
  private tasks: Map<string, Task> = new Map();

  async findById(id: string): Promise<Task | null> {
    return this.tasks.get(id) ?? null;
  }

  async findAll(): Promise<Task[]> {
    return Array.from(this.tasks.values());
  }

  async create(item: Omit<Task, "id">): Promise<Task> {
    const task: Task = { ...item, id: IdGenerator.generate() };
    this.tasks.set(task.id, task);
    return task;
  }

  async update(id: string, updates: Partial<Task>): Promise<Task | null> {
    const task = this.tasks.get(id);
    if (!task) return null;
    const updated = { ...task, ...updates };
    this.tasks.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.tasks.delete(id);
  }
}

// Tomorrow, swap to PostgresTaskRepository without changing ANY business logic.
// That's the power of programming to interfaces.


// ===========================
// DESIGN PATTERN: Strategy
// ===========================

// Define a family of algorithms, encapsulate each one,
// and make them interchangeable.

interface SortStrategy<T> {
  sort(items: T[]): T[];
  readonly name: string;
}

class BubbleSort<T> implements SortStrategy<T> {
  readonly name = "BubbleSort";

  sort(items: T[]): T[] {
    const arr = [...items];  // Don't mutate original
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        const a = arr[j];
        const b = arr[j + 1];
        if (a !== undefined && b !== undefined && a > b) {
          arr[j] = b;
          arr[j + 1] = a;
        }
      }
    }
    return arr;
  }
}

class QuickSort<T> implements SortStrategy<T> {
  readonly name = "QuickSort";

  sort(items: T[]): T[] {
    if (items.length <= 1) return [...items];
    const pivot = items[0];
    if (pivot === undefined) return [];
    const left = items.slice(1).filter(x => x <= pivot);
    const right = items.slice(1).filter(x => x > pivot);
    return [...this.sort(left), pivot, ...this.sort(right)];
  }
}

class Sorter<T> {
  constructor(private strategy: SortStrategy<T>) {}

  setStrategy(strategy: SortStrategy<T>): void {
    this.strategy = strategy;
  }

  sort(items: T[]): T[] {
    console.log(`Sorting with ${this.strategy.name}`);
    return this.strategy.sort(items);
  }
}

const sorter = new Sorter(new BubbleSort<number>());
console.log(sorter.sort([5, 3, 8, 1, 9, 2]));

sorter.setStrategy(new QuickSort());
console.log(sorter.sort([5, 3, 8, 1, 9, 2]));


// ===========================
// RUN THIS FILE
// ===========================

console.log("\n=== Lesson 4.1: Classes & OOP ===\n");

const savings = new SavingsAccount("SAV001", "Rohit", 10000, 0.05);
savings.applyInterest();
console.log("Savings balance:", savings.getBalance());
console.log("");

const profile = new UserProfile("usr_001", "Rohit", "rohit@example.com");
console.log("Serialized:", profile.serialize());
console.log("Cache key:", profile.getCacheKey());
console.log("");

logger1.log("Server started");
logger1.log("All systems operational");

console.log("\n✅ Classes and OOP patterns demonstrated successfully.");
