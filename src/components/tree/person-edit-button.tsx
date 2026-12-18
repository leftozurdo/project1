"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonDialog } from "@/components/tree/person-dialog";
import type { Person } from "@/lib/types";

export function PersonEditButton({
  person,
  familyId,
  userId,
  variant = "secondary",
  label = "Editar ficha",
}: {
  person: Person;
  familyId: string;
  userId: string;
  variant?: "secondary" | "ghost" | "primary";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant={variant} size="sm" onClick={() => setOpen(true)}>
        <Pencil className="h-3.5 w-3.5" aria-hidden /> {label}
      </Button>
      <PersonDialog open={open} onOpenChange={setOpen} familyId={familyId} person={person} userId={userId} />
    </>
  );
}
