"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  MapPin,
  Phone,
  Stethoscope,
  Trash2,
  UserPlus,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { AdminDataCard, thBase, tdBase } from "@/components/admin/admin-data-card";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrator",
  DOCTOR: "Physician",
  NURSE: "Nurse",
  HEALTH_WORKER: "Community Health Worker",
};

const ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"] as const;

export interface ManagedUser {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "DOCTOR" | "NURSE" | "HEALTH_WORKER";
  facilityId: string;
  phone?: string | null;
  jobTitle?: string | null;
  address?: string | null;
  createdAt?: string | null;
  lastLoginAt?: string | null;
  isActive: boolean;
}

export interface ManagedFacility {
  id: string;
  name: string;
  address?: string | null;
  state?: string | null;
  lga?: string | null;
  phone?: string | null;
  isActive: boolean;
}

const optional = z.string().optional().or(z.literal(""));

const inviteSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  role: z.enum(ROLES, { message: "Select a role" }),
  facilityId: z.string().min(1, "Select a facility"),
  phone: optional,
  jobTitle: optional,
  address: optional,
});

type InviteValues = z.infer<typeof inviteSchema>;

function ProfileRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-label-sm text-on-surface-variant">{label}</span>
      <span className="font-body-sm text-on-surface">{value ?? "—"}</span>
    </div>
  );
}

export function UsersManager({
  users,
  facilities,
  consultationCounts,
  currentUserId,
}: {
  users: ManagedUser[];
  facilities: ManagedFacility[];
  consultationCounts: Record<string, number>;
  currentUserId: string;
}) {
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [manageUser, setManageUser] = useState<(ManagedUser & { consultationCount: number }) | null>(null);

  const rows = users.map((u) => ({ ...u, consultationCount: consultationCounts[u.id] ?? 0 }));
  const facilityById = (id: string) => facilities.find((f) => f.id === id)?.name ?? id;

  return (
    <div className="w-full">
      <PageHeader
        title="Users & Roles"
        description="Manage facility staff accounts and access roles."
      >
        <Button onClick={() => setInviteOpen(true)}>
          <UserPlus className="h-4 w-4" /> Invite user
        </Button>
      </PageHeader>

      <AdminDataCard
        title="Staff Accounts"
        meta={
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {rows.length} users
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thBase()}>User</th>
                <th className={thBase()}>Role</th>
                <th className={thBase()}>Facility</th>
                <th className={thBase()}>Status</th>
                <th className={thBase("text-right")}>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low"
                >
                  <td className={tdBase()}>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container font-label-sm font-bold text-on-primary-container">
                        {u.fullName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-headline-sm text-on-surface">{u.fullName}</span>
                        <span className="font-code-metric text-on-surface-variant">{u.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className={tdBase("font-medium text-on-surface")}>
                    {ROLE_LABEL[u.role]}
                  </td>
                  <td className={tdBase()}>{facilityById(u.facilityId)}</td>
                  <td className={tdBase()}>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label-sm font-medium",
                        u.isActive
                          ? "bg-secondary-container/30 text-on-secondary-container"
                          : "bg-surface-container text-on-surface-variant",
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          u.isActive ? "bg-secondary" : "bg-on-surface-variant/50",
                        )}
                      />
                      {u.isActive ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className={tdBase("text-right")}>
                    <button
                      type="button"
                      onClick={() => setManageUser(u)}
                      className="font-label-sm font-semibold text-primary transition-colors hover:text-secondary"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminDataCard>

      {inviteOpen ? (
        <InviteDialog
          facilities={facilities}
          onClose={() => setInviteOpen(false)}
          onSaved={() => {
            setInviteOpen(false);
            router.refresh();
          }}
        />
      ) : null}

      {manageUser ? (
        <ManageDialog
          user={manageUser}
          facilities={facilities}
          currentUserId={currentUserId}
          onClose={() => setManageUser(null)}
          onSaved={() => {
            setManageUser(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function InviteDialog({
  facilities,
  onClose,
  onSaved,
}: {
  facilities: ManagedFacility[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      fullName: "",
      email: "",
      role: "DOCTOR",
      facilityId: "",
      phone: "",
      jobTitle: "",
      address: "",
    },
  });

  const onSubmit = async (values: InviteValues) => {
    setError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to create account.");
        return;
      }
      reset();
      onSaved();
    } catch {
      setError("Network error while creating account.");
    }
  };

  const field = (msg: string | undefined) =>
    msg ? <p className="mt-1 text-xs font-label-sm text-error">{msg}</p> : null;

  return (
    <Sheet title="Invite user" onClose={onClose} width="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="invite-fullName">Full name *</Label>
            <Input id="invite-fullName" placeholder="e.g. Dr. John Doe" {...register("fullName")} />
            {field(errors.fullName?.message)}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-jobTitle">Job title</Label>
            <Input id="invite-jobTitle" placeholder="e.g. Medical Officer" {...register("jobTitle")} />
            {field(errors.jobTitle?.message)}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">Email *</Label>
            <Input
              id="invite-email"
              type="email"
              placeholder="name@phc.local"
              autoComplete="off"
              {...register("email")}
            />
            {field(errors.email?.message)}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-phone">Phone</Label>
            <Input id="invite-phone" type="tel" placeholder="+234 ..." {...register("phone")} />
            {field(errors.phone?.message)}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invite-address">Address</Label>
          <Input id="invite-address" placeholder="Street, town, state" {...register("address")} />
          {field(errors.address?.message)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="invite-role">Role *</Label>
            <Select id="invite-role" {...register("role")}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </Select>
            {field(errors.role?.message)}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-facility">Facility *</Label>
            <Select id="invite-facility" {...register("facilityId")}>
              <option value="">Select facility</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
            {field(errors.facilityId?.message)}
          </div>
        </div>
        {error ? (
          <p className="rounded-lg bg-error-container/40 px-3 py-2 text-xs font-label-sm text-on-error-container">
            {error}
          </p>
        ) : null}
        <p className="font-body-sm text-on-surface-variant">
          Accounts sign in with the shared facility password. The new staff member will appear
          in this list immediately.
        </p>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Create account
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function ManageDialog({
  user,
  facilities,
  currentUserId,
  onClose,
  onSaved,
}: {
  user: ManagedUser & { consultationCount: number };
  facilities: ManagedFacility[];
  currentUserId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [role, setRole] = useState(user.role);
  const [facilityId, setFacilityId] = useState(user.facilityId);
  const [isActive, setIsActive] = useState(user.isActive);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [jobTitle, setJobTitle] = useState(user.jobTitle ?? "");
  const [address, setAddress] = useState(user.address ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isSelf = user.id === currentUserId;
  const facility = facilities.find((f) => f.id === facilityId);
  const facilityLine = [facility?.address, [facility?.lga, facility?.state].filter(Boolean).join(", ")]
    .filter(Boolean)
    .join(", ");

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, facilityId, isActive, phone, jobTitle, address }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to save changes.");
        return;
      }
      onSaved();
    } catch {
      setError("Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${user.fullName}'s account? This cannot be undone.`)) return;
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to delete account.");
        return;
      }
      onSaved();
    } catch {
      setError("Network error while deleting account.");
    } finally {
      setDeleting(false);
    }
  };

  const resetPassword = async () => {
    if (
      !window.confirm(
        `Generate a new password for ${user.fullName}? The old password stops working immediately.`,
      )
    ) {
      return;
    }
    setError(null);
    setResetting(true);
    try {
      const res = await fetch(`/api/users/${user.id}/password`, { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to reset the password.");
        return;
      }
      const data = (await res.json()) as { password: string };
      setNewPassword(data.password);
    } catch {
      setError("Network error while resetting the password.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <Sheet title="Manage user" onClose={onClose} width="lg">
      <div className="flex items-center gap-3 rounded-xl bg-surface-container p-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline-sm font-bold text-on-primary-container">
          {user.fullName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-headline-sm text-on-surface">{user.fullName}</p>
          <p className="truncate font-code-metric text-on-surface-variant">{user.email}</p>
          <p className="font-code-metric text-xs text-on-surface-variant/70">{user.id}</p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label-sm font-medium",
            user.isActive
              ? "bg-secondary-container/30 text-on-secondary-container"
              : "bg-surface-container text-on-surface-variant",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              user.isActive ? "bg-secondary" : "bg-on-surface-variant/50",
            )}
          />
          {user.isActive ? "Active" : "Disabled"}
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-outline-variant p-4">
        <p className="mb-3 font-label-md font-semibold text-on-surface">Profile</p>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <ProfileRow label="Role" value={ROLE_LABEL[user.role]} />
          <ProfileRow label="Consultations" value={`${user.consultationCount}`} />
          <ProfileRow
            label="Phone"
            value={
              user.phone ? (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-on-surface-variant" /> {user.phone}
                </span>
              ) : null
            }
          />
          <ProfileRow label="Job title" value={user.jobTitle} />
          <ProfileRow
            label="Address"
            value={
              user.address ? (
                <span className="inline-flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-on-surface-variant" />{" "}
                  {user.address}
                </span>
              ) : null
            }
          />
          <ProfileRow label="Status" value={user.isActive ? "Active" : "Disabled"} />
          <ProfileRow
            label="Account created"
            value={
              user.createdAt ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-on-surface-variant" />{" "}
                  {formatDate(user.createdAt)}
                </span>
              ) : null
            }
          />
          <ProfileRow
            label="Last login"
            value={
              user.lastLoginAt ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-on-surface-variant" />{" "}
                  {formatDateTime(user.lastLoginAt)}
                </span>
              ) : (
                "Never"
              )
            }
          />
        </div>
        {facility ? (
          <div className="mt-3 rounded-lg bg-surface-container px-3 py-2.5">
            <span className="font-label-sm text-on-surface-variant">
              <Stethoscope className="mr-1 inline h-3.5 w-3.5" />
              {facility.name}
              {facility.phone ? ` • ${facility.phone}` : ""}
            </span>
            {facilityLine ? (
              <p className="font-body-sm text-on-surface-variant">{facilityLine}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="manage-role">Role</Label>
            <Select
              id="manage-role"
              value={role}
              onChange={(e) => setRole(e.target.value as ManagedUser["role"])}
              disabled={isSelf}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </Select>
            {isSelf ? (
              <p className="text-xs font-label-sm text-on-surface-variant">
                You cannot change your own role.
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manage-facility">Facility</Label>
            <Select id="manage-facility" value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="manage-phone">Phone</Label>
            <Input id="manage-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manage-jobTitle">Job title</Label>
            <Input id="manage-jobTitle" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="manage-address">Address</Label>
          <Input id="manage-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>

        <label
          className={cn(
            "flex items-center justify-between rounded-lg border border-outline px-3.5 py-3",
            isSelf ? "cursor-not-allowed opacity-60" : "cursor-pointer",
          )}
        >
          <span className="flex flex-col">
            <span className="font-label-md text-on-surface">Account active</span>
            <span className="font-body-sm text-on-surface-variant">
              Disabled accounts cannot sign in.
            </span>
          </span>
          <input
            type="checkbox"
            checked={isActive}
            disabled={isSelf}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
        </label>

        {newPassword ? (
          <div className="rounded-lg border border-secondary/40 bg-secondary-container/20 p-3.5">
            <p className="flex items-center gap-1.5 font-label-md font-semibold text-on-surface">
              <KeyRound className="h-4 w-4 text-secondary" />
              New temporary password
            </p>
            <p className="mt-0.5 font-body-sm text-on-surface-variant">
              Shown once — hand it to {user.fullName} now. They can change it later via “Forgot
              password”.
            </p>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-outline bg-surface-container-lowest px-3 py-2">
              <code className="min-w-0 flex-1 select-all break-all font-code-metric text-on-surface">
                {newPassword}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(newPassword);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
                className="shrink-0 rounded-md p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                aria-label="Copy password"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-secondary" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="rounded-lg bg-error-container/40 px-3 py-2 text-xs font-label-sm text-on-error-container">
            {error}
          </p>
        ) : null}

        <div className="grid gap-2 pt-1 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="destructive"
              onClick={remove}
              disabled={isSelf || deleting}
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {isSelf ? "You can't delete yourself" : "Delete account"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={resetPassword}
              disabled={resetting}
            >
              {resetting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Reset password
            </Button>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={save} disabled={saving || isSelf}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save changes
            </Button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}