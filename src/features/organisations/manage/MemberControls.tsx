"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  approveRequest,
  banMember,
  changeMemberRole,
  denyRequest,
  removeMember,
  unbanMember,
} from "./actions";
import type { ManageResult } from "./schema";

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<ManageResult>, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };
  return { pending, error, run };
}

export function MemberControls({
  organisationId,
  memberId,
  name,
  status,
  role,
  roles,
  canRemove,
  canBan,
  canUnban,
}: {
  organisationId: string;
  memberId: string;
  name: string;
  status: "ACTIVE" | "BANNED" | "PENDING";
  role: string;
  roles: readonly ("ADMIN" | "MODERATOR" | "MEMBER")[];
  canRemove: boolean;
  canBan: boolean;
  canUnban: boolean;
}) {
  const { pending, error, run } = useRun();
  const ref = { organisationId, memberId };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {roles.length > 0 && status === "ACTIVE" && (
          <select
            aria-label={`Role for ${name}`}
            className="h-10 rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            value={role}
            disabled={pending}
            onChange={(e) =>
              run(
                () => changeMemberRole({ ...ref, role: e.target.value }),
                e.target.value === "ADMIN" ? `Make ${name} an admin?` : undefined,
              )
            }
          >
            {!roles.includes(role as never) && <option value={role}>{role}</option>}
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        )}
        {canUnban && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => unbanMember(ref))}>
            Unban
          </Button>
        )}
        {canBan && (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(() => banMember(ref), `Ban ${name}? They will lose access and can't rejoin.`)}
          >
            Ban
          </Button>
        )}
        {canRemove && (
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => run(() => removeMember(ref), `Remove ${name} from the organisation?`)}
          >
            Remove
          </Button>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function RequestControls({
  organisationId,
  memberId,
  name,
}: {
  organisationId: string;
  memberId: string;
  name: string;
}) {
  const { pending, error, run } = useRun();
  const ref = { organisationId, memberId };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <Button size="sm" disabled={pending} onClick={() => run(() => approveRequest(ref))}>
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => denyRequest(ref), `Deny the request from ${name}?`)}
        >
          Deny
        </Button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
