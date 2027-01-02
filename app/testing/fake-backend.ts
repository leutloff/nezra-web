import { vi } from "vitest";

import type { StoredQuickCheck } from "../../lib/backend/quick-checks";
import type { VisitorOutcome } from "../../lib/backend/visitor";
import { quickCheckConstants, valuesOf } from "../../lib/quick-check/constants";
import type { SavedInputs } from "../use-saving";

// Stands in for the Server Actions and the identity in the browser. Use it with:
// vi.mock("./quick-check-actions", async () => (await import("./testing/fake-backend")).actions);
// vi.mock("../lib/backend/visitor", async () => (await import("./testing/fake-backend")).visitor);

const unavailable = { ok: false, error: "unavailable" } as const;

/** The state of the backend. Tests change it directly. */
export const backend = {
  /** The checks of the visitor, the most recently changed one last. */
  checks: [] as StoredQuickCheck[],
  hasVisitor: false,
  isReachable: true,
  acceptsVisitors: true,
  deletedIndustries: [] as number[],
  /** The IDs of the created checks by their creation keys. */
  createdIds: new Map<string, string>(),
};

let lastId = 0;
/** Counts up with every save, in place of a time. */
let changes = 0;

export function resetBackend() {
  Object.assign(backend, {
    checks: [],
    hasVisitor: false,
    isReachable: true,
    acceptsVisitors: true,
    deletedIndustries: [],
    createdIds: new Map(),
  });
  for (const mock of [...Object.values(actions), ...Object.values(visitor)]) mock.mockClear();
}

/** A check as the backend returns it. */
export function storedCheck(change: Partial<StoredQuickCheck> = {}): StoredQuickCheck {
  lastId += 1;
  changes += 1;
  return {
    id: `check-${lastId}`,
    ownerId: "visitor",
    createdAt: `change ${changes}`,
    updatedAt: `change ${changes}`,
    industryId: 3,
    tours: [{ start: "04:00", end: "12:00" }],
    kmPerDay: 120,
    workDays: [1, 2, 3, 4, 5, 6],
    vehicleCount: 3,
    vehicleClassId: "compact-van",
    consumptionKwhPer100Km: 22,
    // The screen calculates the result itself.
    decision: "GO",
    reasons: [],
    totalPowerKw: 0,
    constantsVersion: quickCheckConstants.version,
    constantValues: valuesOf(quickCheckConstants),
    ...change,
  };
}

/** Lets a returning visitor open the page. */
export function givenSavedCheck(change: Partial<StoredQuickCheck> = {}): StoredQuickCheck {
  const check = storedCheck(change);
  backend.hasVisitor = true;
  backend.checks.push(check);
  return check;
}

function store(inputs: SavedInputs, earlier: StoredQuickCheck | null) {
  if (!backend.isReachable) return unavailable;
  if (!backend.hasVisitor) return { ok: false, error: "no_visitor" } as const;
  if (inputs.industryId !== null && backend.deletedIndustries.includes(inputs.industryId)) {
    return { ok: false, error: "unknown_industry" } as const;
  }
  const { id, ...rest } = storedCheck(inputs);
  const quickCheck = { ...rest, id: earlier?.id ?? id };
  backend.checks = [...backend.checks.filter((check) => check !== earlier), quickCheck];
  return { ok: true, quickCheck } as const;
}

export const actions = {
  createQuickCheck: vi.fn(async (creationKey: string, inputs: SavedInputs) => {
    const id = backend.createdIds.get(creationKey);
    const answer = store(inputs, backend.checks.find((check) => check.id === id) ?? null);
    if (answer.ok) backend.createdIds.set(creationKey, answer.quickCheck.id);
    return answer;
  }),
  updateQuickCheck: vi.fn(async (id: string, inputs: SavedInputs) => {
    if (!backend.isReachable) return unavailable;
    const earlier = backend.checks.find((check) => check.id === id);
    return earlier ? store(inputs, earlier) : ({ ok: false, error: "not_found" } as const);
  }),
  readLatestQuickCheck: vi.fn(async () =>
    backend.isReachable
      ? ({ ok: true, quickCheck: backend.checks.at(-1) ?? null } as const)
      : unavailable,
  ),
  deleteAllQuickChecks: vi.fn(async () => {
    if (!backend.isReachable) return unavailable;
    backend.checks = [];
    return { ok: true } as const;
  }),
};

export const visitor = {
  ensureVisitor: vi.fn(async (): Promise<VisitorOutcome> => {
    if (backend.hasVisitor) return { ok: true };
    if (!backend.isReachable) return unavailable;
    if (!backend.acceptsVisitors) return { ok: false, error: "switched_off" };
    backend.hasVisitor = true;
    return { ok: true };
  }),
  forgetVisitor: vi.fn(async (): Promise<{ ok: true } | typeof unavailable> => {
    backend.hasVisitor = false;
    return { ok: true };
  }),
};
