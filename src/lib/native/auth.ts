import { compare, hash as bcrypt } from "bcryptjs";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { D1Database } from "./d1";
type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(
    name: string,
    value: string,
    options: {
      httpOnly?: boolean;
      secure?: boolean;
      sameSite?: "lax" | "strict" | "none";
      path?: string;
      maxAge?: number;
    },
  ): unknown;
  delete(name: string): unknown;
};
type EmailBinding = {
  send(input: {
    to: string;
    from: { email: string; name: string };
    subject: string;
    text: string;
    html?: string;
  }): Promise<unknown>;
};
export type AuthEnvironment = {
  DB: D1Database;
  EMAIL?: EmailBinding;
  AUTH_EMAIL_FROM?: string;
  AUTH_SITE_URL?: string;
};
const COOKIE = "mopc_session";
const AGE = 30 * 86400;
const digest = (x: string) => createHash("sha256").update(x).digest("hex");
const now = () => new Date().toISOString();
const message = (s: string) => ({
  data: { user: null, session: null },
  error: Error(s),
});
function publicUser(row: any) {
  return row
    ? {
        id: row.id,
        email: row.email,
        phone: undefined,
        email_confirmed_at: row.email_confirmed_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
        app_metadata: { provider: "email" },
        user_metadata: {},
        aud: "authenticated",
      }
    : null;
}
export function nativeAuth(env: AuthEnvironment, jar?: CookieJar) {
  const db = env.DB;
  const query = (sql: string, ...values: any[]) =>
    db.prepare(sql).bind(...values);
  async function getUser() {
    try {
      const raw = jar?.get(COOKIE)?.value;
      if (!raw || !/^[a-f0-9]{64}$/.test(raw))
        return { data: { user: null }, error: null };
      const row = await query(
        "SELECT u.id,u.email,u.email_confirmed_at,u.created_at,u.updated_at FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.disabled=0 AND u.email_confirmed_at IS NOT NULL",
        digest(raw),
        now(),
      ).first();
      return { data: { user: publicUser(row) }, error: null };
    } catch (e) {
      return { data: { user: null }, error: e as Error };
    }
  }
  async function signInWithPassword(input: {
    email: string;
    password: string;
  }) {
    try {
      if (!jar || input.password.length < 8 || input.password.length > 128)
        return message("Invalid credentials");
      const email = input.email.trim().toLowerCase();
      const row = await query(
        "SELECT * FROM auth_users WHERE lower(email)=? LIMIT 1",
        email,
      ).first();
      if (
        !row ||
        row.disabled ||
        !row.email_confirmed_at ||
        !(await compare(input.password, row.password_hash))
      )
        return message("Invalid credentials");
      const raw = randomBytes(32).toString("hex"),
        stamp = now(),
        expires = new Date(Date.now() + AGE * 1000).toISOString();
      const old = jar.get(COOKIE)?.value;
      const stmts = [
        query("DELETE FROM auth_sessions WHERE expires_at<=?", stamp),
      ];
      if (old)
        stmts.push(
          query("DELETE FROM auth_sessions WHERE token_hash=?", digest(old)),
        );
      stmts.push(
        query(
          "INSERT INTO auth_sessions(id,user_id,token_hash,created_at,expires_at) VALUES(?,?,?,?,?)",
          randomUUID(),
          row.id,
          digest(raw),
          stamp,
          expires,
        ),
      );
      await db.batch(stmts);
      jar.set(COOKIE, raw, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: AGE,
      });
      return { data: { user: publicUser(row), session: {} }, error: null };
    } catch {
      return message("Unable to sign in");
    }
  }
  async function signOut(_options?: unknown) {
    try {
      const raw = jar?.get(COOKIE)?.value;
      if (raw)
        await query(
          "DELETE FROM auth_sessions WHERE token_hash=?",
          digest(raw),
        ).run();
      jar?.delete(COOKIE);
      return { error: null };
    } catch {
      return { error: Error("Unable to sign out") };
    }
  }
  async function signUp(input: {
    email: string;
    password: string;
    options?: unknown;
  }) {
    try {
      if (!env.EMAIL || !env.AUTH_EMAIL_FROM || !env.AUTH_SITE_URL)
        return message("Email verification is not configured");
      const email = input.email.trim().toLowerCase();
      if (
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
        input.password.length < 8 ||
        Buffer.byteLength(input.password, "utf8") > 72
      )
        return message("Invalid credentials");
      const existing = await query(
        "SELECT id,email_confirmed_at FROM auth_users WHERE lower(email)=?",
        email,
      ).first();
      if (existing?.email_confirmed_at)
        return { data: { user: null, session: null }, error: null };
      const id = existing?.id ?? randomUUID(),
        secret = randomBytes(32).toString("hex"),
        stamp = now(),
        expires = new Date(Date.now() + 3600000).toISOString();
      const passwordHash = await bcrypt(input.password, 12);
      const stmts = [];
      if (!existing)
        stmts.push(
          query(
            "INSERT INTO auth_users(id,email,password_hash,created_at,updated_at) VALUES(?,?,?,?,?)",
            id,
            email,
            passwordHash,
            stamp,
            stamp,
          ),
        );
      // Each email token is bound to the requested password; verification applies it atomically.
      stmts.push(
        query(
          "DELETE FROM native_auth_verifications WHERE user_id=? AND used_at IS NULL",
          id,
        ),
        query(
          "INSERT INTO native_auth_verifications(token_hash,user_id,pending_password_hash,expires_at) VALUES(?,?,?,?)",
          digest(secret),
          id,
          passwordHash,
          expires,
        ),
      );
      await db.batch(stmts);
      const link = new URL("/auth/confirm", env.AUTH_SITE_URL);
      link.searchParams.set("token_hash", secret);
      link.searchParams.set("type", "signup");
      await env.EMAIL.send({
        to: email,
        from: { email: env.AUTH_EMAIL_FROM, name: "MOPC" },
        subject: "تأكيد حساب MOPC",
        text:
          "لتأكيد حسابك على موبك، افتح هذا الرابط خلال ساعة:\n" +
          link.href +
          "\nلو لم تطلب إنشاء حساب، تجاهل الرسالة.",
      });
      return { data: { user: null, session: null }, error: null };
    } catch {
      return message("Unable to register");
    }
  }
  async function verifyOtp(input: { token_hash: string; type: string }) {
    try {
      if (
        !/^[a-f0-9]{64}$/.test(input.token_hash) ||
        !["signup", "email"].includes(input.type)
      )
        return { error: Error("Invalid verification") };
      const t = digest(input.token_hash),
        stamp = now();
      const result = await db.batch([
        query(
          "UPDATE auth_users SET email_confirmed_at=?,updated_at=?,password_hash=(SELECT pending_password_hash FROM native_auth_verifications WHERE token_hash=? AND expires_at>? AND used_at IS NULL) WHERE id=(SELECT user_id FROM native_auth_verifications WHERE token_hash=? AND expires_at>? AND used_at IS NULL) AND disabled=0 AND email_confirmed_at IS NULL RETURNING id",
          stamp,
          stamp,
          t,
          stamp,
          t,
          stamp,
        ),
        query(
          "UPDATE native_auth_verifications SET used_at=? WHERE token_hash=? AND expires_at>? AND used_at IS NULL",
          stamp,
          t,
          stamp,
        ),
      ]);
      return {
        error: result[0]?.results?.length
          ? null
          : Error("Invalid verification"),
      };
    } catch {
      return { error: Error("Verification failed") };
    }
  }
  return {
    getUser,
    signInWithPassword,
    signOut,
    signUp,
    verifyOtp,
    exchangeCodeForSession: async (_code?: string) => ({
      error: Error("OAuth exchange unsupported"),
    }),
    admin: {
      getUserById: async (id: string) => {
        try {
          const row = await query(
            "SELECT id,email,email_confirmed_at,created_at,updated_at FROM auth_users WHERE id=?",
            id,
          ).first();
          return { data: { user: publicUser(row) }, error: null };
        } catch (e) {
          return { data: { user: null }, error: e as Error };
        }
      },
    },
  };
}
