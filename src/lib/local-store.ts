import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

// ── Default user (no auth required) ──
export const LOCAL_USER = {
  id: "local-user-001",
  email: "user@local.dev",
  full_name: "Local User",
};

// ── Types ──
type Record = { id: string; [key: string]: unknown };
type InsertRecord = { id?: string; [key: string]: unknown };
type FilterFn = (record: Record) => boolean;

// ── Store file path ──
const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

// ── Collections ──
type CollectionName =
  | "projects"
  | "files"
  | "sops"
  | "diagrams"
  | "jobs"
  | "sop_revisions";

interface StoreData {
  projects: Record[];
  files: Record[];
  sops: Record[];
  diagrams: Record[];
  jobs: Record[];
  sop_revisions: Record[];
}

// ── Singleton Store ──
class LocalStore {
  private data: StoreData;
  private loaded = false;

  constructor() {
    this.data = {
      projects: [],
      files: [],
      sops: [],
      diagrams: [],
      jobs: [],
      sop_revisions: [],
    };
  }

  private ensureLoaded() {
    if (this.loaded) return;
    this.loaded = true;

    // Ensure directories exist
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(UPLOADS_DIR))
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });

    // Load from file if exists
    if (fs.existsSync(STORE_FILE)) {
      try {
        const raw = fs.readFileSync(STORE_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        this.data = { ...this.data, ...parsed };
      } catch {
        // Corrupted file, start fresh
      }
    }
  }

  private save() {
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STORE_FILE, JSON.stringify(this.data, null, 2));
    } catch (e) {
      console.error("Failed to save store:", e);
    }
  }

  // ── Query builder (mimics Supabase's chained API) ──

  from(collection: CollectionName) {
    this.ensureLoaded();
    return new QueryBuilder(this.data, collection, () => this.save());
  }
}

class QueryBuilder {
  private data: StoreData;
  private collection: CollectionName;
  private saveFn: () => void;

  constructor(data: StoreData, collection: CollectionName, saveFn: () => void) {
    this.data = data;
    this.collection = collection;
    this.saveFn = saveFn;
  }

  select(fields?: string) {
    return new SelectQuery(
      this.data,
      this.collection,
      this.saveFn,
      fields
    );
  }

  insert(records: InsertRecord | InsertRecord[]) {
    const arr = Array.isArray(records) ? records : [records];
    const now = new Date().toISOString();

    const inserted: Record[] = arr.map((r) => ({
      ...r,
      id: r.id || uuidv4(),
      created_at: r.created_at || now,
      updated_at: r.updated_at || now,
    } as Record));

    this.data[this.collection].push(...inserted);
    this.saveFn();

    return new InsertResult(inserted);
  }

  update(updates: Partial<Record>) {
    return new UpdateQuery(
      this.data,
      this.collection,
      this.saveFn,
      updates
    );
  }

  delete() {
    return new DeleteQuery(this.data, this.collection, this.saveFn);
  }
}

// ── Select Query ──
class SelectQuery {
  private data: StoreData;
  private collection: CollectionName;
  private saveFn: () => void;
  private filters: FilterFn[] = [];
  private _fields?: string;
  private _orderField?: string;
  private _orderAsc = true;
  private _limitCount?: number;
  private _countMode = false;

  constructor(
    data: StoreData,
    collection: CollectionName,
    saveFn: () => void,
    fields?: string
  ) {
    this.data = data;
    this.collection = collection;
    this.saveFn = saveFn;
    this._fields = fields;

    // Check if count is requested
    if (fields && fields.includes("count")) {
      this._countMode = true;
    }
  }

  eq(field: string, value: unknown) {
    this.filters.push((r) => r[field] === value);
    return this;
  }

  neq(field: string, value: unknown) {
    this.filters.push((r) => r[field] !== value);
    return this;
  }

  in(field: string, values: unknown[]) {
    this.filters.push((r) => values.includes(r[field]));
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }) {
    this._orderField = field;
    this._orderAsc = opts?.ascending ?? true;
    return this;
  }

  limit(count: number) {
    this._limitCount = count;
    return this;
  }

  single() {
    const results = this._execute();
    const item = results[0] || null;
    return { data: item, error: item ? null : { message: "Not found" }, count: results.length };
  }

  then(
    resolve: (value: { data: Record[] | null; error: null; count: number }) => void
  ) {
    const results = this._execute();
    resolve({ data: results, error: null, count: results.length });
  }

  async toPromise() {
    const results = this._execute();
    return { data: results, error: null, count: results.length };
  }

  private _execute(): Record[] {
    let records = [...this.data[this.collection]];

    for (const filter of this.filters) {
      records = records.filter(filter);
    }

    if (this._orderField) {
      const field = this._orderField;
      const asc = this._orderAsc;
      records.sort((a, b) => {
        const va = a[field] as string;
        const vb = b[field] as string;
        if (va < vb) return asc ? -1 : 1;
        if (va > vb) return asc ? 1 : -1;
        return 0;
      });
    }

    if (this._limitCount) {
      records = records.slice(0, this._limitCount);
    }

    return records;
  }

  execute() {
    return { data: this._execute(), error: null, count: this._execute().length };
  }
}

// ── Insert Result ──
class InsertResult {
  private inserted: Record[];

  constructor(inserted: Record[]) {
    this.inserted = inserted;
  }

  select() {
    return this;
  }

  single() {
    return {
      data: this.inserted[0] || null,
      error: null,
    };
  }

  then(resolve: (value: { data: Record[]; error: null }) => void) {
    resolve({ data: this.inserted, error: null });
  }
}

// ── Update Query ──
class UpdateQuery {
  private data: StoreData;
  private collection: CollectionName;
  private saveFn: () => void;
  private updates: Partial<Record>;
  private filters: FilterFn[] = [];

  constructor(
    data: StoreData,
    collection: CollectionName,
    saveFn: () => void,
    updates: Partial<Record>
  ) {
    this.data = data;
    this.collection = collection;
    this.saveFn = saveFn;
    this.updates = updates;
  }

  eq(field: string, value: unknown) {
    this.filters.push((r) => r[field] === value);
    return this;
  }

  select() {
    return this;
  }

  single() {
    const result = this._execute();
    return { data: result[0] || null, error: null };
  }

  then(resolve: (value: { data: Record[]; error: null }) => void) {
    resolve({ data: this._execute(), error: null });
  }

  private _execute(): Record[] {
    const updated: Record[] = [];
    const collection = this.data[this.collection];

    for (let i = 0; i < collection.length; i++) {
      const record = collection[i];
      const matches = this.filters.every((f) => f(record));
      if (matches) {
        collection[i] = {
          ...record,
          ...this.updates,
          updated_at: new Date().toISOString(),
        };
        updated.push(collection[i]);
      }
    }

    if (updated.length > 0) this.saveFn();
    return updated;
  }
}

// ── Delete Query ──
class DeleteQuery {
  private data: StoreData;
  private collection: CollectionName;
  private saveFn: () => void;
  private filters: FilterFn[] = [];

  constructor(
    data: StoreData,
    collection: CollectionName,
    saveFn: () => void
  ) {
    this.data = data;
    this.collection = collection;
    this.saveFn = saveFn;
  }

  eq(field: string, value: unknown) {
    this.filters.push((r) => r[field] === value);
    return this;
  }

  then(resolve: (value: { error: null }) => void) {
    this._execute();
    resolve({ error: null });
  }

  private _execute() {
    this.data[this.collection] = this.data[this.collection].filter(
      (r) => !this.filters.every((f) => f(r))
    );
    this.saveFn();
  }

  execute() {
    this._execute();
    return { error: null };
  }
}

// ── Singleton Export ──
const globalForStore = globalThis as unknown as { __localStore?: LocalStore };
export const store = globalForStore.__localStore ?? new LocalStore();
globalForStore.__localStore = store;

// ── Helper to get upload path ──
export function getUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR))
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return UPLOADS_DIR;
}
