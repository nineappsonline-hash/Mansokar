import { nativeTables, type TableMeta } from "./schema";

export type Value = string | number | null | ArrayBuffer;
export type Row = Record<string, any>;
export interface D1Statement {
  bind(...values: Value[]): D1Statement;
  all<T = Row>(): Promise<{
    results: T[];
    success: boolean;
    meta?: { changes?: number };
  }>;
  first<T = Row>(): Promise<T | null>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}
export interface D1Database {
  prepare(sql: string): D1Statement;
  batch<T = Row>(
    statements: D1Statement[],
  ): Promise<{ results: T[]; success: boolean; meta?: { changes?: number } }[]>;
}
export type QueryResult = {
  data: any;
  error: Error | null;
  count: number | null;
};
const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"';
const tableMeta = (s: string): TableMeta => {
  const t = nativeTables[s];
  if (!t) throw Error("Unknown native table");
  return t;
};
function qualified(table: string, column: string, alias: string): string {
  if (!Object.hasOwn(tableMeta(table).columns, column))
    throw Error("Unknown native column");
  return quote(alias) + "." + quote(column);
}
function bindValue(table: string, column: string, value: any): Value {
  if (value === null || value === undefined) return null;
  const kind = tableMeta(table).columns[column];
  if (!kind) throw Error("Unknown native column");
  if (kind === "jsonb") return JSON.stringify(value);
  if (kind === "boolean")
    return Number(value === true || value === 1 || value === "true");
  if (kind === "integer" || kind === "bigint") {
    const n = Number(value);
    if (!Number.isSafeInteger(n)) throw Error("Invalid integer");
    return n;
  }
  return String(value);
}
function decode(table: string, row: Row): Row {
  const cloned = { ...row };
  for (const [col, kind] of Object.entries(tableMeta(table).columns)) {
    if (cloned[col] === null || cloned[col] === undefined) continue;
    if (kind === "jsonb" && typeof cloned[col] === "string")
      cloned[col] = JSON.parse(cloned[col]);
    if (kind === "boolean") cloned[col] = Boolean(cloned[col]);
  }
  return cloned;
}
type Relation = { table: string; local: string; remote: string; many: boolean };
function relation(table: string, related: string): Relation {
  const f = tableMeta(table).foreign.find((x) => x.table === related);
  if (f)
    return {
      table: related,
      local: f.column,
      remote: f.referenced,
      many: false,
    };
  const r = tableMeta(related).foreign.find((x) => x.table === table);
  if (r)
    return {
      table: related,
      local: r.referenced,
      remote: r.column,
      many: true,
    };
  throw Error("Unknown native relation");
}
type Field = {
  column?: string;
  name: string;
  fields?: Field[];
  inner?: boolean;
};
function splitFields(input: string) {
  let parts: string[] = [],
    depth = 0,
    start = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      parts.push(input.slice(start, i));
      start = i + 1;
    }
    if (depth < 0) throw Error("Invalid projection");
  }
  if (depth) throw Error("Invalid projection");
  parts.push(input.slice(start));
  return parts.map((s) => s.trim()).filter(Boolean);
}
function fields(table: string, input: string): Field[] {
  const out: Field[] = [];
  for (const term of splitFields(input)) {
    if (term === "*") {
      out.push(
        ...Object.keys(tableMeta(table).columns).map((column) => ({
          column,
          name: column,
        })),
      );
      continue;
    }
    const nested = term.match(/^([A-Za-z_][A-Za-z0-9_]*)(!inner)?\((.*)\)$/);
    if (nested) {
      relation(table, nested[1]);
      out.push({
        name: nested[1],
        inner: !!nested[2],
        fields: fields(nested[1], nested[3]),
      });
      continue;
    }
    const c = term.replace(/^"|"$/g, "");
    qualified(table, c, "t");
    out.push({ column: c, name: c });
  }
  return out;
}
let aliasSerial = 0;
function embed(table: string, alias: string, f: Field): string {
  const r = relation(table, f.name),
    a = "r" + ++aliasSerial,
    target = quote(r.table) + " " + quote(a);
  const nested = f.fields!.map((child) => {
    const expr = child.column
      ? qualified(r.table, child.column, a)
      : embed(r.table, a, child);
    let v = expr;
    if (child.column) {
      const k = tableMeta(r.table).columns[child.column];
      if (k === "jsonb") v = "json(" + expr + ")";
      else if (k === "boolean")
        v =
          "CASE WHEN " +
          expr +
          " IS NULL THEN NULL WHEN " +
          expr +
          " THEN json('true') ELSE json('false') END";
    } else v = "json(" + expr + ")";
    return "'" + child.name + "'," + v;
  });
  const object = "json_object(" + nested.join(",") + ")";
  const condition =
    qualified(r.table, r.remote, a) + "=" + qualified(table, r.local, alias);
  return r.many
    ? "(SELECT COALESCE(json_group_array(" +
        object +
        "),'[]') FROM " +
        target +
        " WHERE " +
        condition +
        ")"
    : "(SELECT " +
        object +
        " FROM " +
        target +
        " WHERE " +
        condition +
        " LIMIT 1)";
}
function asJsonField(f: Field, row: Row) {
  if (f.fields && typeof row[f.name] === "string")
    row[f.name] = JSON.parse(row[f.name]);
}
type Filter = { sql: string; params: Value[] };
export class NativeQuery implements PromiseLike<QueryResult> {
  private projection = "*";
  private returning = false;
  private filters: Filter[] = [];
  private sorts: string[] = [];
  private max = 1000;
  private offset = 0;
  private mode: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private records: Row[] = [];
  private conflict?: string;
  private ignoreDuplicates = false;
  private head = false;
  private counted = false;
  private cardinality: "many" | "one" | "maybe" = "many";
  constructor(
    private database: D1Database,
    private table: string,
  ) {
    tableMeta(table);
  }
  select(projection = "*", options: { head?: boolean; count?: string } = {}) {
    this.projection = projection;
    this.returning = this.mode !== "select";
    this.counted = options.count === "exact";
    this.head = !!options.head;
    return this;
  }
  private expression(col: string, alias = "t") {
    const m = col.match(
      /^([A-Za-z_][A-Za-z0-9_]*)->>([A-Za-z_][A-Za-z0-9_]*)$/,
    );
    if (m) {
      if (tableMeta(this.table).columns[m[1]] !== "jsonb")
        throw Error("Invalid JSON column");
      return (
        "json_extract(" +
        qualified(this.table, m[1], alias) +
        ",'$." +
        m[2] +
        "')"
      );
    }
    return qualified(this.table, col, alias);
  }
  private oneFilter(col: string, op: string, value: any): Filter {
    const remote = col.match(
      /^([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)$/,
    );
    if (remote) {
      const rel = relation(this.table, remote[1]),
        alias = "f" + ++aliasSerial;
      const f = this.compare(
        rel.table,
        qualified(rel.table, remote[2], alias),
        remote[2],
        op,
        value,
      );
      return {
        sql:
          "EXISTS (SELECT 1 FROM " +
          quote(rel.table) +
          " " +
          quote(alias) +
          " WHERE " +
          qualified(rel.table, rel.remote, alias) +
          "=" +
          qualified(this.table, rel.local, "t") +
          " AND " +
          f.sql +
          ")",
        params: f.params,
      };
    }
    const expr = this.expression(col);
    return this.compare(this.table, expr, col, op, value);
  }
  private compare(
    table: string,
    expr: string,
    col: string,
    op: string,
    value: any,
  ): Filter {
    if (op === "is" || ((op === "eq" || op === "neq") && value == null)) {
      if (value === null || value === "null")
        return {
          sql: expr + (op === "neq" ? " IS NOT NULL" : " IS NULL"),
          params: [],
        };
      if (value !== "true" && value !== "false" && typeof value !== "boolean")
        throw Error("Invalid IS operand");
      return {
        sql: expr + " IS ?",
        params: [Number(value === true || value === "true")],
      };
    }
    if (op === "in") {
      if (!Array.isArray(value)) throw Error("Invalid IN operand");
      const vals = value.map((v) => bindValue(table, col, v));
      return {
        sql: expr + " IN (SELECT value FROM json_each(?))",
        params: [JSON.stringify(vals)],
      };
    }
    const ops: Record<string, string> = {
      eq: "=",
      neq: "<>",
      gt: ">",
      gte: ">=",
      lt: "<",
      lte: "<=",
      like: "LIKE",
      ilike: "LIKE",
    };
    if (!ops[op]) throw Error("Unsupported native filter");
    const param = col.includes("->>")
      ? String(value)
      : bindValue(table, col, value);
    if (op === "ilike")
      return { sql: "lower(" + expr + ") LIKE lower(?)", params: [param] };
    return { sql: expr + " " + ops[op] + " ?", params: [param] };
  }
  private add(col: string, op: string, v: any) {
    this.filters.push(this.oneFilter(col, op, v));
    return this;
  }
  eq(c: string, v: any) {
    return this.add(c, "eq", v);
  }
  neq(c: string, v: any) {
    return this.add(c, "neq", v);
  }
  gt(c: string, v: any) {
    return this.add(c, "gt", v);
  }
  gte(c: string, v: any) {
    return this.add(c, "gte", v);
  }
  lt(c: string, v: any) {
    return this.add(c, "lt", v);
  }
  lte(c: string, v: any) {
    return this.add(c, "lte", v);
  }
  is(c: string, v: any) {
    return this.add(c, "is", v);
  }
  in(c: string, v: any[]) {
    return this.add(c, "in", v);
  }
  like(c: string, v: any) {
    return this.add(c, "like", v);
  }
  ilike(c: string, v: any) {
    return this.add(c, "ilike", v);
  }
  or(input: string) {
    const fs = input.split(",").map((term) => {
      const m = term.match(
        /^([A-Za-z_][A-Za-z0-9_]*(?:->>[A-Za-z_][A-Za-z0-9_]*)?)\.(eq|neq|gt|gte|lt|lte|is|like|ilike)\.(.*)$/,
      );
      if (!m) throw Error("Invalid native OR filter");
      return this.oneFilter(m[1], m[2], m[3]);
    });
    this.filters.push({
      sql: "(" + fs.map((f) => f.sql).join(" OR ") + ")",
      params: fs.flatMap((f) => f.params),
    });
    return this;
  }
  order(col: string, opt: { ascending?: boolean } = {}) {
    this.sorts.push(
      this.expression(col) + (opt.ascending === false ? " DESC" : " ASC"),
    );
    return this;
  }
  limit(n: number) {
    if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid limit");
    this.max = Math.min(n, 1000);
    return this;
  }
  range(from: number, to: number) {
    if (
      !Number.isSafeInteger(from) ||
      !Number.isSafeInteger(to) ||
      from < 0 ||
      to < from
    )
      throw Error("Invalid range");
    this.offset = from;
    return this.limit(to - from + 1);
  }
  single() {
    this.cardinality = "one";
    return this;
  }
  maybeSingle() {
    this.cardinality = "maybe";
    return this;
  }
  insert(r: Row | Row[]) {
    this.mode = "insert";
    this.records = Array.isArray(r) ? r : [r];
    return this;
  }
  update(r: Row) {
    this.mode = "update";
    this.records = [r];
    return this;
  }
  upsert(
    r: Row | Row[],
    opt: { onConflict?: string; ignoreDuplicates?: boolean } = {},
  ) {
    this.mode = "upsert";
    this.records = Array.isArray(r) ? r : [r];
    this.conflict = opt.onConflict;
    this.ignoreDuplicates = !!opt.ignoreDuplicates;
    return this;
  }
  delete() {
    this.mode = "delete";
    return this;
  }
  private where(extra: Filter[] = []) {
    const all = [...this.filters, ...extra];
    return {
      sql: all.length ? " WHERE " + all.map((f) => f.sql).join(" AND ") : "",
      params: all.flatMap((f) => f.params),
    };
  }
  private projectionSql(f: Field[]) {
    return f
      .map((x) =>
        x.column
          ? qualified(this.table, x.column, "t") + " AS " + quote(x.name)
          : embed(this.table, "t", x) + " AS " + quote(x.name),
      )
      .join(", ");
  }
  private async exec(): Promise<QueryResult> {
    try {
      const meta = tableMeta(this.table),
        qtable = quote(this.table);
      let rows: Row[] = [],
        count: number | null = null;
      const f = fields(this.table, this.projection);
      if (this.mode === "select") {
        const extras: Filter[] = f
          .filter((x) => x.inner)
          .map((x) => {
            const r = relation(this.table, x.name);
            return {
              sql:
                "EXISTS (SELECT 1 FROM " +
                quote(r.table) +
                " r WHERE " +
                qualified(r.table, r.remote, "r") +
                "=" +
                qualified(this.table, r.local, "t") +
                ")",
              params: [],
            };
          });
        const w = this.where(extras);
        if (this.counted) {
          const c = await this.database
            .prepare("SELECT count(*) n FROM " + qtable + " t" + w.sql)
            .bind(...w.params)
            .first<{ n: number }>();
          count = Number(c?.n || 0);
        }
        if (!this.head) {
          const sql =
            "SELECT " +
            this.projectionSql(f) +
            " FROM " +
            qtable +
            " t" +
            w.sql +
            (this.sorts.length ? " ORDER BY " + this.sorts.join(",") : "") +
            " LIMIT ? OFFSET ?";
          rows = (
            await this.database
              .prepare(sql)
              .bind(...w.params, this.max, this.offset)
              .all()
          ).results;
        }
      } else if (this.mode === "insert" || this.mode === "upsert") {
        const statements = this.records.map((row) => {
          const keys = Object.keys(row);
          if (!keys.length) throw Error("Empty insert");
          keys.forEach((k) => qualified(this.table, k, "t"));
          const cols = keys.map(quote),
            vals = keys.map((k) => bindValue(this.table, k, row[k]));
          let sql =
            "INSERT INTO " +
            qtable +
            " (" +
            cols.join(",") +
            ") VALUES (" +
            keys.map(() => "?").join(",") +
            ")";
          if (this.mode === "upsert") {
            const c =
              this.conflict?.split(",").map((s) => s.trim()) || meta.primary;
            c.forEach((k) => qualified(this.table, k, "t"));
            const update = keys.filter((k) => !c.includes(k));
            sql +=
              " ON CONFLICT (" +
              c.map(quote).join(",") +
              ") DO " +
              (this.ignoreDuplicates || !update.length
                ? "NOTHING"
                : "UPDATE SET " +
                  update
                    .map((k) => quote(k) + "=excluded." + quote(k))
                    .join(","));
          }
          if (this.returning)
            sql +=
              " RETURNING " +
              f
                .map((x) => {
                  if (!x.column) throw Error("Nested write return unsupported");
                  return quote(x.column);
                })
                .join(",");
          return this.database.prepare(sql).bind(...vals);
        });
        if (statements.length) {
          const result = await this.database.batch(statements);
          if (result.some((r) => !r.success))
            throw Error("Native write failed");
          rows = result.flatMap((r) => r.results || []);
        }
      } else {
        if (!this.filters.length) throw Error("Refuse unfiltered native write");
        const w = this.where();
        let sql: string, params: Value[];
        if (this.mode === "update") {
          const record = this.records[0],
            keys = Object.keys(record);
          keys.forEach((k) => qualified(this.table, k, "t"));
          if (!keys.length) throw Error("Empty update");
          sql =
            "UPDATE " +
            qtable +
            " AS t SET " +
            keys.map((k) => quote(k) + "=?").join(",") +
            w.sql;
          params = [
            ...keys.map((k) => bindValue(this.table, k, record[k])),
            ...w.params,
          ];
        } else {
          sql = "DELETE FROM " + qtable + " AS t" + w.sql;
          params = w.params;
        }
        if (this.returning)
          sql +=
            " RETURNING " +
            f
              .map((x) => {
                if (!x.column) throw Error("Nested write return unsupported");
                return quote(x.column);
              })
              .join(",");
        const r = await this.database
          .prepare(sql)
          .bind(...params)
          .all();
        if (!r.success) throw Error("Native write failed");
        rows = r.results || [];
      }
      rows = rows.map((r) => {
        const decoded = decode(this.table, r);
        f.forEach((x) => asJsonField(x, decoded));
        return decoded;
      });
      if (this.head) return { data: null, error: null, count };
      if (this.mode !== "select" && !this.returning)
        return { data: null, error: null, count };
      if (this.cardinality !== "many") {
        if (rows.length > 1 || (!rows.length && this.cardinality === "one"))
          throw Error("Expected exactly one native row");
        return { data: rows[0] ?? null, error: null, count };
      }
      return { data: rows, error: null, count };
    } catch (e) {
      return {
        data: null,
        error:
          e instanceof Error ? e : Error("Native database operation failed"),
        count: null,
      };
    }
  }
  then<T1 = QueryResult, T2 = never>(
    resolve?: ((value: QueryResult) => T1 | PromiseLike<T1>) | null,
    reject?: ((reason: any) => T2 | PromiseLike<T2>) | null,
  ) {
    return this.exec().then(resolve, reject);
  }
}
export const nativeQuery = (db: D1Database, table: string) =>
  new NativeQuery(db, table);
