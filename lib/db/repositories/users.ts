import { query, queryOne, execute } from "../connection";

export interface DbUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  facility_id: string;
  phone: string | null;
  job_title: string | null;
  address: string | null;
  created_at: string | null;
  last_login_at: string | null;
  is_active: boolean | number;
}

function rowToUser(r: DbUser) {
  return {
    id: r.id,
    email: r.email,
    fullName: r.full_name,
    role: r.role as "ADMIN" | "DOCTOR" | "NURSE" | "HEALTH_WORKER",
    facilityId: r.facility_id,
    phone: r.phone,
    jobTitle: r.job_title,
    address: r.address,
    createdAt: r.created_at,
    lastLoginAt: r.last_login_at,
    isActive: Boolean(r.is_active),
  };
}

export async function getAllUsers() {
  const rows = await query<DbUser>("SELECT * FROM users");
  return rows.map(rowToUser);
}

export async function getUserById(id: string) {
  const r = await queryOne<DbUser>("SELECT * FROM users WHERE id = ?", [id]);
  return r ? rowToUser(r) : undefined;
}

export async function getProviderName(userId: string) {
  const u = await getUserById(userId);
  return u?.fullName ?? "Unknown";
}

export async function getProviderNames(): Promise<Record<string, string>> {
  const rows = await query<{ id: string; full_name: string }>(
    "SELECT id, full_name FROM users",
  );
  return Object.fromEntries(rows.map((r) => [r.id, r.full_name]));
}

export async function createUser(data: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  facilityId: string;
  phone?: string;
  jobTitle?: string;
  address?: string;
}) {
  await execute(
    `INSERT INTO users (id, email, full_name, role, facility_id, phone, job_title, address, created_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
    [
      data.id,
      data.email,
      data.fullName,
      data.role,
      data.facilityId,
      data.phone || null,
      data.jobTitle || null,
      data.address || null,
      new Date().toISOString(),
    ],
  );
}

export async function findUserByEmail(email: string) {
  const r = await queryOne<DbUser>("SELECT * FROM users WHERE email = ?", [email]);
  return r ? rowToUser(r) : undefined;
}

export async function updateUser(
  id: string,
  data: { role?: string; facilityId?: string; isActive?: boolean; phone?: string; jobTitle?: string; address?: string },
) {
  const sets: string[] = [];
  const values: unknown[] = [];
  const push = (col: string, value: unknown) => {
    values.push(value);
    sets.push(`${col} = ?`);
  };
  if (data.role !== undefined) push("role", data.role);
  if (data.facilityId !== undefined) push("facility_id", data.facilityId);
  if (data.isActive !== undefined) push("is_active", data.isActive);
  if (data.phone !== undefined) push("phone", data.phone || null);
  if (data.jobTitle !== undefined) push("job_title", data.jobTitle || null);
  if (data.address !== undefined) push("address", data.address || null);
  if (sets.length === 0) return;
  values.push(id);
  await execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, values);
}

export async function setLastLogin(id: string) {
  await execute("UPDATE users SET last_login_at = ? WHERE id = ?", [new Date().toISOString(), id]);
}

export async function getPasswordHash(id: string): Promise<string | null> {
  const r = await queryOne<{ password_hash: string | null }>(
    "SELECT password_hash FROM users WHERE id = ?",
    [id],
  );
  return r?.password_hash ?? null;
}

export async function setPassword(id: string, passwordHash: string) {
  await execute(
    "UPDATE users SET password_hash = ?, password_reset_token = NULL, password_reset_expires_at = NULL WHERE id = ?",
    [passwordHash, id],
  );
}

export async function createPasswordReset(id: string, token: string, expiresAt: string) {
  await execute(
    "UPDATE users SET password_reset_token = ?, password_reset_expires_at = ? WHERE id = ?",
    [token, expiresAt, id],
  );
}

export async function getUserByResetToken(token: string) {
  const r = await queryOne<DbUser>(
    "SELECT * FROM users WHERE password_reset_token = ?",
    [token],
  );
  if (!r) return undefined;
  return {
    id: r.id,
    email: r.email,
    fullName: r.full_name,
    expiresAt: (
      await queryOne<{ password_reset_expires_at: string | null }>(
        "SELECT password_reset_expires_at FROM users WHERE id = ?",
        [r.id],
      )
    )?.password_reset_expires_at,
  };
}

export async function getConsultationCounts(): Promise<Record<string, number>> {
  const rows = await query<{ provider_id: string; count: number }>(
    "SELECT provider_id, COUNT(*) AS count FROM consultations GROUP BY provider_id",
  );
  return Object.fromEntries(rows.map((r) => [r.provider_id, Number(r.count)]));
}

export async function deleteUser(id: string) {
  await execute("DELETE FROM users WHERE id = ?", [id]);
}