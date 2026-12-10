"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { Select } from "@/components/ui/select";
import {
  approveRequest,
  banMember,
  changeMemberRole,
  denyRequest,
  removeMember,
  unbanMember,
} from "./actions";
import type { ManageResult } from "./schema";

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  MODERATOR: "Moderator",
  MEMBER: "Member",
};

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<ManageResult>) => {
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
          <Select
            aria-label={`Role for ${name}`}
            className="h-10 w-auto min-w-[7.5rem]"
            value={role}
            disabled={pending}
            onChange={(e) => run(() => changeMemberRole({ ...ref, role: e.target.value }))}
          >
            {!roles.includes(role as never) && <option value={role}>{ROLE_LABEL[role] ?? role}</option>}
            {roles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r] ?? r}
              </option>
            ))}
          </Select>
        )}
        {canUnban && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => unbanMember(ref))}>
            {pending ? "Updating..." : "Unban"}
          </Button>
        )}
        {canBan && (
          <ConfirmActionButton
            label="Ban"
            confirmLabel={`Ban ${name}`}
            disabled={pending}
            onConfirm={() => run(() => banMember(ref))}
          />
        )}
        {canRemove && (
          <ConfirmActionButton
            label="Remove"
            confirmLabel="Remove"
            variant="destructive"
            disabled={pending}
            onConfirm={() => run(() => removeMember(ref))}
          />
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
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => run(() => approveRequest(ref))}>
          {pending ? "Saving..." : "Approve"}
        </Button>
        <ConfirmActionButton
          label="Deny"
          confirmLabel={`Deny ${name}`}
          variant="outline"
          disabled={pending}
          onConfirm={() => run(() => denyRequest(ref))}
        />
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
