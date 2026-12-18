"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RelationsDialog } from "@/components/tree/relations-dialog";
import type { Person, Relationship } from "@/lib/types";

export function PersonRelationsButton({
  person,
  people,
  relationships,
  userId,
  canEdit,
}: {
  person: Person;
  people: Person[];
  relationships: Relationship[];
  userId: string;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <Users className="h-3.5 w-3.5" aria-hidden /> Editar relaciones
      </Button>
      <RelationsDialog
        open={open}
        onOpenChange={setOpen}
        person={person}
        people={people}
        relationships={relationships}
        familyId={person.family_id}
        userId={userId}
        canEdit={canEdit}
      />
    </>
  );
}
