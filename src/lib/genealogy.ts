import type { Person, Relationship, RelationshipRole } from "./types";

export interface LaidOutNode {
  id: string;
  x: number; // centro de la tarjeta
  y: number; // borde superior de la tarjeta
  gen: number;
  unitId: string;
}

export interface TreeLink {
  kind: "partner" | "parent";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** puntos de la curva ortogonal padre → hijo */
  points?: { x: number; y: number }[];
}

export interface TreeLayout {
  nodes: Record<string, LaidOutNode>;
  links: TreeLink[];
  width: number;
  height: number;
  generations: number;
  unitByPerson: Record<string, string>;
}

export const CARD_W = 172;
export const CARD_H = 78;
export const PARTNER_GAP = 26;
export const SIBLING_GAP = 30;
export const GEN_GAP = 92;
export const PADDING = 56;

/**
 * Calcula la posición de cada persona en el árbol.
 * - Las parejas se colocan juntas formando una "unidad".
 * - Cada generación ocupa una fila.
 * - Los progenitores se centran sobre sus descendientes.
 */
export function layoutTree(people: Person[], relationships: Relationship[]): TreeLayout {
  const ids = people.map((p) => p.id);
  const idSet = new Set(ids);
  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  const partnersOf = new Map<string, string[]>();
  for (const id of ids) {
    parentsOf.set(id, []);
    childrenOf.set(id, []);
    partnersOf.set(id, []);
  }
  for (const r of relationships) {
    if (!idSet.has(r.from_person) || !idSet.has(r.to_person)) continue;
    if (r.kind === "parent") {
      parentsOf.get(r.to_person)!.push(r.from_person);
      childrenOf.get(r.from_person)!.push(r.to_person);
    } else {
      partnersOf.get(r.from_person)!.push(r.to_person);
      partnersOf.get(r.to_person)!.push(r.from_person);
    }
  }

  // 1) Generaciones (relajación; el esquema impide ciclos)
  const gen = new Map<string, number>();
  ids.forEach((id) => gen.set(id, 0));
  for (let iter = 0; iter < ids.length + 2; iter++) {
    let changed = false;
    for (const r of relationships) {
      if (!idSet.has(r.from_person) || !idSet.has(r.to_person)) continue;
      if (r.kind === "parent") {
        const need = (gen.get(r.from_person) ?? 0) + 1;
        if ((gen.get(r.to_person) ?? 0) < need) {
          gen.set(r.to_person, need);
          changed = true;
        }
      } else {
        const a = gen.get(r.from_person) ?? 0;
        const b = gen.get(r.to_person) ?? 0;
        if (a !== b) {
          gen.set(r.from_person, Math.max(a, b));
          gen.set(r.to_person, Math.max(a, b));
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  // Normalizar para que la generación más antigua sea 0
  const minGen = Math.min(...Array.from(gen.values()));
  if (Number.isFinite(minGen)) ids.forEach((id) => gen.set(id, (gen.get(id) ?? 0) - minGen));

  // 2) Unidades (parejas + individuales)
  const unitByPerson: Record<string, string> = {};
  const units = new Map<string, { id: string; members: string[]; gen: number }>();
  const visited = new Set<string>();
  for (const id of sortedByGenName(ids, gen, people)) {
    if (visited.has(id)) continue;
    const group: string[] = [id];
    visited.add(id);
    for (const partner of partnersOf.get(id) ?? []) {
      if (visited.has(partner)) continue;
      if ((gen.get(partner) ?? 0) !== (gen.get(id) ?? 0)) continue;
      visited.add(partner);
      group.push(partner);
    }
    const unitId = id;
    group.forEach((m) => (unitByPerson[m] = unitId));
    units.set(unitId, { id: unitId, members: group, gen: gen.get(id) ?? 0 });
  }

  // 3) Hijos por unidad y progenitores por unidad
  const childUnitsOf = new Map<string, Set<string>>();
  const parentUnitsOf = new Map<string, Set<string>>();
  for (const uid of units.keys()) {
    childUnitsOf.set(uid, new Set());
    parentUnitsOf.set(uid, new Set());
  }
  for (const r of relationships) {
    if (r.kind !== "parent" || !idSet.has(r.from_person) || !idSet.has(r.to_person)) continue;
    const pu = unitByPerson[r.from_person];
    const cu = unitByPerson[r.to_person];
    if (!pu || !cu || pu === cu) continue;
    childUnitsOf.get(pu)!.add(cu);
    parentUnitsOf.get(cu)!.add(pu);
  }

  const unitWidth = (uid: string) => {
    const n = units.get(uid)!.members.length;
    return n * CARD_W + (n - 1) * PARTNER_GAP;
  };

  // 4) Colocación: raíces (unidades sin progenitores), de arriba abajo
  const placed = new Set<string>();
  const unitX = new Map<string, number>(); // centro de la unidad
  let cursor = PADDING;

  const placedChildren = new Map<string, Set<string>>();

  function placeSubtree(uid: string, depthGuard = 0): number {
    if (placed.has(uid) || depthGuard > units.size + 2) {
      // ya colocada: devolver su centro para no romper el cálculo del padre
      return unitX.get(uid) ?? cursor + unitWidth(uid) / 2;
    }
    placed.add(uid);
    const kids = Array.from(childUnitsOf.get(uid) ?? [])
      .filter((k) => !placed.has(k))
      .sort((a, b) => byGenNameUnit(a, b));
    const ownW = unitWidth(uid);
    // Frontera izquierda disponible ANTES de colocar a los descendientes
    const startCursor = cursor;

    if (kids.length === 0) {
      const center = cursor + ownW / 2;
      unitX.set(uid, center);
      cursor += ownW + SIBLING_GAP;
      if (!placedChildren.has(uid)) placedChildren.set(uid, new Set());
      return center;
    }

    const childCenters: number[] = [];
    for (const kid of kids) {
      const c = placeSubtree(kid);
      childCenters.push(c);
      placedChildren.get(uid)?.add(kid);
    }
    const first = childCenters[0];
    const last = childCenters[childCenters.length - 1];
    const groupCenter = (first + last) / 2;
    // Centrar sobre los hijos; solo desplazar si invade lo ya colocado a la izquierda
    const center = Math.max(groupCenter, startCursor + ownW / 2);
    const shift = center - groupCenter;
    if (shift > 0.5) shiftSubtree(kids, shift, new Set([uid]));
    unitX.set(uid, center);
    cursor = Math.max(cursor, center + ownW / 2 + SIBLING_GAP);
    return center;
  }

  function shiftSubtree(unitIds: string[], dx: number, seen: Set<string>) {
    for (const uid of unitIds) {
      if (seen.has(uid)) continue;
      seen.add(uid);
      unitX.set(uid, (unitX.get(uid) ?? 0) + dx);
      const kids = Array.from(childUnitsOf.get(uid) ?? []);
      shiftSubtree(kids, dx, seen);
    }
  }

  function byGenNameUnit(a: string, b: string) {
    const ua = units.get(a)!;
    const ub = units.get(b)!;
    if (ua.gen !== ub.gen) return ua.gen - ub.gen;
    return nameOf(ua.members[0]).localeCompare(nameOf(ub.members[0]), "es");
  }

  const roots = Array.from(units.keys())
    .filter((uid) => (parentUnitsOf.get(uid)?.size ?? 0) === 0)
    .sort(byGenNameUnit);

  for (const root of roots) placeSubtree(root);
  // Unidades que solo tienen progenitores ya colocados (p. ej. hijos de dos familias)
  const remaining = Array.from(units.keys()).filter((uid) => !placed.has(uid)).sort(byGenNameUnit);
  for (const uid of remaining) placeSubtree(uid);

  // 5) Posiciones finales
  const nodes: Record<string, LaidOutNode> = {};
  let maxRight = 0;
  let maxGen = 0;
  for (const uid of units.keys()) {
    const u = units.get(uid)!;
    const cx = unitX.get(uid) ?? PADDING + unitWidth(uid) / 2;
    const totalW = unitWidth(uid);
    let left = cx - totalW / 2;
    for (const pid of u.members) {
      nodes[pid] = {
        id: pid,
        x: left + CARD_W / 2,
        y: PADDING + u.gen * (CARD_H + GEN_GAP),
        gen: u.gen,
        unitId: uid,
      };
      left += CARD_W + PARTNER_GAP;
      maxRight = Math.max(maxRight, nodes[pid].x + CARD_W / 2);
      maxGen = Math.max(maxGen, u.gen);
    }
  }

  // 6) Enlaces
  const links: TreeLink[] = [];
  const seenPartner = new Set<string>();
  for (const r of relationships) {
    if (r.kind !== "partner" || !nodes[r.from_person] || !nodes[r.to_person]) continue;
    const a = nodes[r.from_person];
    const b = nodes[r.to_person];
    if (a.gen !== b.gen) continue;
    const key = [r.from_person, r.to_person].sort().join("|");
    if (seenPartner.has(key)) continue;
    seenPartner.add(key);
    const left = a.x < b.x ? a : b;
    const right = a.x < b.x ? b : a;
    links.push({
      kind: "partner",
      x1: left.x + CARD_W / 2,
      y1: left.y + CARD_H / 2,
      x2: right.x - CARD_W / 2,
      y2: right.y + CARD_H / 2,
    });
  }

  // Enlaces padre → hijos (uno por unidad hijo, desde la unidad del primer progenitor colocado)
  const drawnChildUnits = new Set<string>();
  for (const pu of units.keys()) {
    if (!placed.has(pu)) continue;
    const kids = Array.from(childUnitsOf.get(pu) ?? []);
    for (const cu of kids) {
      if (drawnChildUnits.has(cu)) continue;
      // Preferir la unidad del progenitor de menor generación que ya esté colocada
      const u = units.get(pu)!;
      const kidUnit = units.get(cu)!;
      const kidMembers = kidUnit.members.filter((m) => parentsOf.get(m)?.some((p) => u.members.includes(p)));
      if (kidMembers.length === 0) continue;
      drawnChildUnits.add(cu);

      const memberNodes = u.members.map((m) => nodes[m]).filter(Boolean);
      const startX =
        memberNodes.length > 1
          ? (Math.min(...memberNodes.map((n) => n.x)) + Math.max(...memberNodes.map((n) => n.x))) / 2
          : memberNodes[0].x;
      const startY = memberNodes[0].y + CARD_H;
      const childY = kidUnit.gen * (CARD_H + GEN_GAP) + PADDING;
      const midY = startY + (childY - startY) / 2;

      for (const km of kidMembers) {
        const kn = nodes[km];
        links.push({
          kind: "parent",
          x1: startX,
          y1: startY,
          x2: kn.x,
          y2: childY,
          points: [
            { x: startX, y: startY },
            { x: startX, y: midY },
            { x: kn.x, y: midY },
            { x: kn.x, y: childY },
          ],
        });
      }
    }
  }

  return {
    nodes,
    links,
    width: maxRight + PADDING,
    height: PADDING * 2 + (maxGen + 1) * CARD_H + maxGen * GEN_GAP,
    generations: maxGen + 1,
    unitByPerson,
  };

  function nameOf(id: string) {
    const p = people.find((x) => x.id === id);
    return p ? p.first_name : "";
  }
}

function sortedByGenName(ids: string[], gen: Map<string, number>, people: Person[]) {
  const byId = new Map(people.map((p) => [p.id, p]));
  return [...ids].sort((a, b) => {
    const ga = gen.get(a) ?? 0;
    const gb = gen.get(b) ?? 0;
    if (ga !== gb) return ga - gb;
    return (byId.get(a)?.first_name ?? "").localeCompare(byId.get(b)?.first_name ?? "", "es");
  });
}

export function romanGeneration(n: number) {
  const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  return numerals[n] ?? String(n + 1);
}

/** Palabra del rol de una relación de filiación: madre, padre o sin especificar. */
export function parentRoleWord(role: RelationshipRole | null | undefined, capitalized = false): string {
  const word = role === "mother" ? "madre" : role === "father" ? "padre" : "madre o padre";
  return capitalized ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

/** Etiqueta corta del rol: «Madre», «Padre» o «Sin especificar». */
export function parentRoleTag(role: RelationshipRole | null | undefined): string {
  return role === "mother" ? "Madre" : role === "father" ? "Padre" : "Sin especificar";
}

/** «hija», «hijo» o «hijo/a» según el género (dato de identidad) de la persona. */
export function childWord(gender: Person["gender"] | null | undefined): string {
  return gender === "female" ? "hija" : gender === "male" ? "hijo" : "hijo/a";
}

/**
 * Etiqueta de parentesco de `otherId` respecto a `meId`.
 *
 * El parentesco directo (madre/padre) se toma del rol guardado en la relación,
 * nunca del género. El género solo decide la palabra cuando el vínculo no tiene
 * un rol propio en la relación (hijo/hija, hermano/hermana, abuelo/abuela…); si
 * no se ha especificado, se usa una forma neutra («hijo/a», «abuelo/a»).
 */
export function kinshipLabel(
  meId: string | null | undefined,
  otherId: string,
  people: Person[],
  relationships: Relationship[],
): string {
  if (!meId) return "Familiar";
  if (meId === otherId) return "Tú";
  const byId = new Map(people.map((p) => [p.id, p]));
  const other = byId.get(otherId);
  if (!other) return "Familiar";

  const parents = new Map<string, Set<string>>();
  const children = new Map<string, Set<string>>();
  const partners = new Map<string, Set<string>>();
  const parentRole = new Map<string, RelationshipRole>();
  for (const r of relationships) {
    if (r.kind === "parent") {
      if (!children.has(r.from_person)) children.set(r.from_person, new Set());
      if (!parents.has(r.to_person)) parents.set(r.to_person, new Set());
      children.get(r.from_person)!.add(r.to_person);
      parents.get(r.to_person)!.add(r.from_person);
      parentRole.set(`${r.from_person}>${r.to_person}`, r.role);
    } else {
      if (!partners.has(r.from_person)) partners.set(r.from_person, new Set());
      if (!partners.has(r.to_person)) partners.set(r.to_person, new Set());
      partners.get(r.from_person)!.add(r.to_person);
      partners.get(r.to_person)!.add(r.from_person);
    }
  }
  const g = (s?: Set<string>) => s ?? new Set<string>();
  const f = other.gender === "female";
  const m = other.gender === "male";
  const pick = (fem: string, masc: string, neutral: string) => (f ? fem : m ? masc : neutral);

  const myParents = g(parents.get(meId));
  const myChildren = g(children.get(meId));
  const myPartners = g(partners.get(meId));
  const mySiblings = new Set<string>();
  for (const p of myParents) for (const c of g(children.get(p))) if (c !== meId) mySiblings.add(c);

  if (myParents.has(otherId)) {
    const role = parentRole.get(`${otherId}>${meId}`);
    if (role === "mother") return "Tu madre";
    if (role === "father") return "Tu padre";
    return "Tu madre o padre";
  }
  if (myChildren.has(otherId)) return pick("Tu hija", "Tu hijo", "Tu hijo/a");
  if (mySiblings.has(otherId)) return pick("Tu hermana", "Tu hermano", "Tu hermano/a");
  if (myPartners.has(otherId)) return "Tu pareja";

  // Abuelos
  for (const p of myParents) for (const gp of g(parents.get(p))) if (gp === otherId) return pick("Tu abuela", "Tu abuelo", "Tu abuelo/a");
  // Nietos
  for (const c of myChildren) for (const gc of g(children.get(c))) if (gc === otherId) return pick("Tu nieta", "Tu nieto", "Tu nieto/a");
  // Tíos
  for (const p of myParents) {
    for (const gp of g(parents.get(p))) {
      for (const u of g(children.get(gp))) {
        if (u !== p && u === otherId) return pick("Tu tía", "Tu tío", "Tu tío/a");
      }
    }
  }
  // Sobrinos
  for (const s of mySiblings) for (const c of g(children.get(s))) if (c === otherId) return pick("Tu sobrina", "Tu sobrino", "Tu sobrino/a");
  // Primos
  const uncles = new Set<string>();
  for (const p of myParents) for (const gp of g(parents.get(p))) for (const u of g(children.get(gp))) if (u !== p) uncles.add(u);
  for (const u of uncles) for (const c of g(children.get(u))) if (c === otherId) return pick("Tu prima", "Tu primo", "Tu primo/a");
  // Suegros
  for (const p of myPartners) for (const sp of g(parents.get(p))) if (sp === otherId) return pick("Tu suegra", "Tu suegro", "Tu suegro/a");
  // Hermanos del cónyuge → cuñados
  for (const p of myPartners) for (const sp of g(parents.get(p))) for (const c of g(children.get(sp))) {
    if (c !== p && c === otherId) return pick("Tu cuñada", "Tu cuñado", "Tu cuñado/a");
  }
  // Pareja de un hijo/a
  for (const c of myChildren) for (const pc of g(partners.get(c))) if (pc === otherId) return pick("Tu nuera", "Tu yerno", "Tu yerno o nuera");

  return "Familiar";
}

/** Devuelve las generaciones ordenadas y el número de generaciones del árbol. */
export function countGenerations(layout: TreeLayout) {
  return layout.generations;
}
