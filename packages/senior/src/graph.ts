import type { Learner } from "./schemas";

export type ConflictEdge = {
  a: string;
  b: string;
  weight: number;
  learnerIds: string[];
};

export type ConflictGraph = {
  subjects: string[];
  edges: ConflictEdge[];
  adjacency: Map<string, Map<string, ConflictEdge>>;
};

function pairKey(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function buildSubjectConflictGraph(
  learners: Learner[],
  subjectIds?: string[],
): ConflictGraph {
  const subjects = [...new Set(subjectIds ?? learners.flatMap((l) => l.electiveChoices))].sort();
  const adjacency = new Map<string, Map<string, ConflictEdge>>();
  for (const s of subjects) adjacency.set(s, new Map());

  for (const learner of learners) {
    const choices = [...new Set(learner.electiveChoices)].sort();
    for (let i = 0; i < choices.length; i++) {
      for (let j = i + 1; j < choices.length; j++) {
        const [a, b] = pairKey(choices[i], choices[j]);
        if (!adjacency.has(a)) adjacency.set(a, new Map());
        if (!adjacency.has(b)) adjacency.set(b, new Map());
        const edge = adjacency.get(a)!.get(b);
        if (edge) {
          edge.weight += 1;
          edge.learnerIds.push(learner.admissionNo);
        } else {
          const newEdge: ConflictEdge = { a, b, weight: 1, learnerIds: [learner.admissionNo] };
          adjacency.get(a)!.set(b, newEdge);
          adjacency.get(b)!.set(a, newEdge);
        }
      }
    }
  }

  const edges: ConflictEdge[] = [];
  const seen = new Set<string>();
  for (const [a, neighbors] of adjacency) {
    for (const [b, edge] of neighbors) {
      const key = `${edge.a}::${edge.b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(edge);
    }
  }
  edges.sort((x, y) => y.weight - x.weight || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));

  return { subjects, edges, adjacency };
}

export function isThreeColorable(subjects: string[], edges: ConflictEdge[]): boolean {
  const nodes = [...subjects].sort();
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) adj.set(n, new Set());
  for (const e of edges) {
    if (!adj.has(e.a)) adj.set(e.a, new Set());
    if (!adj.has(e.b)) adj.set(e.b, new Set());
    adj.get(e.a)!.add(e.b);
    adj.get(e.b)!.add(e.a);
  }

  // Order nodes by degree descending for faster backtracking.
  const order = [...adj.keys()].sort((a, b) => (adj.get(b)!.size - adj.get(a)!.size) || a.localeCompare(b));
  const color = new Map<string, 0 | 1 | 2>();

  function canColor(node: string, c: 0 | 1 | 2): boolean {
    for (const n of adj.get(node) ?? []) {
      if (color.get(n) === c) return false;
    }
    return true;
  }

  function dfs(i: number): boolean {
    if (i >= order.length) return true;
    const node = order[i];
    for (const c of [0, 1, 2] as const) {
      if (!canColor(node, c)) continue;
      color.set(node, c);
      if (dfs(i + 1)) return true;
      color.delete(node);
    }
    return false;
  }

  return dfs(0);
}

export function isFeasibleInThreeColumns(learners: Learner[], subjectIds?: string[]): boolean {
  const graph = buildSubjectConflictGraph(learners, subjectIds);
  return isThreeColorable(graph.subjects, graph.edges);
}
