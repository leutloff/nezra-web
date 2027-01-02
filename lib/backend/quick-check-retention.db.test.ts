import { Client } from "pg";
import { afterAll, afterEach, beforeAll, expect, inject, test, vi } from "vitest";

import { connect, connectAdmin, deleteVisitors, signInVisitor } from "./testing/visitors";

const JOB = "select private.delete_expired_quick_checks()";

// The API can neither backdate rows nor run the cleanup.
const database = new Client({ connectionString: inject("localBackend").databaseUrl });
const visitorIds: string[] = [];

beforeAll(async () => {
  await database.connect();
});

afterEach(async () => {
  await deleteVisitors(...visitorIds.splice(0));
});

afterAll(async () => {
  await database.end();
});

async function newVisitor(age = "0 days") {
  const visitor = await signInVisitor();
  visitorIds.push(visitor.id);
  await database.query(
    "update auth.users set created_at = now() - $2::interval where id = $1",
    [visitor.id, age],
  );
  return visitor;
}

/** Inserts a check last changed at the time given as an SQL expression. */
async function insertCheck(ownerId: string, updatedAt = "now()"): Promise<string> {
  const { rows } = await database.query(
    `insert into public.quick_checks (
       owner_id, tour_start, tour_end, km_per_day, work_days, vehicle_count, vehicle_class,
       consumption_kwh_per_100_km, decision, reasons, total_power_kw, constants_version, grid_limit_kw,
       max_charging_power_per_vehicle_kw, base_load_kw, charging_efficiency, updated_at
     ) values (
       $1, '06:00', '10:00', 80, '{1}', 1, 'small-car', 16, 'GO', '{}', 5, '1.0.0', 44, 11, 4, 0.9,
       ${updatedAt}
     ) returning id`,
    [ownerId],
  );
  return rows[0].id;
}

test("the cleanup deletes a check 12 months after its last change", async () => {
  const { id: ownerId } = await newVisitor();
  await insertCheck(ownerId, "now() - interval '12 months' - interval '1 minute'");
  const kept = await insertCheck(ownerId, "now() - interval '12 months' + interval '1 minute'");

  await database.query(JOB);

  const { data } = await connectAdmin().from("quick_checks").select("id").eq("owner_id", ownerId);
  expect(data).toEqual([{ id: kept }]);
});

test("the cleanup deletes only identities older than 30 days without checks", async () => {
  const unused = await newVisitor("31 days");
  const withCheck = await newVisitor("31 days");
  const recent = await newVisitor("29 days");
  const check = await insertCheck(withCheck.id);

  await database.query(JOB);

  const users = await database.query("select id from auth.users where id = any ($1)", [
    [unused.id, withCheck.id, recent.id],
  ]);
  expect(users.rows.map(({ id }) => id).sort()).toEqual([withCheck.id, recent.id].sort());
  const { data } = await withCheck.client.from("quick_checks").select("id");
  expect(data).toEqual([{ id: check }]);
});

test("the cleanup keeps an identity whose first check is being saved right now", async () => {
  const { id: ownerId } = await newVisitor("31 days");
  const cleanup = new Client({ connectionString: inject("localBackend").databaseUrl });
  await cleanup.connect();

  try {
    await database.query("begin");
    const check = await insertCheck(ownerId);
    const finished = cleanup.query(JOB);
    await vi.waitFor(async () => {
      const { rows } = await database.query(
        "select 1 from pg_stat_activity where query = $1 and wait_event_type = 'Lock'",
        [JOB],
      );
      expect(rows).toHaveLength(1);
    });
    await database.query("commit");
    await finished;

    const { rows } = await database.query(
      "select id from public.quick_checks where owner_id = $1",
      [ownerId],
    );
    expect(rows).toEqual([{ id: check }]);
  } finally {
    await database.query("rollback");
    await cleanup.end();
  }
});

test("the cleanup keeps an old identity that is not anonymous", async () => {
  const { id } = await newVisitor("31 days");
  await database.query("update auth.users set is_anonymous = false where id = $1", [id]);

  await database.query(JOB);

  const users = await database.query("select id from auth.users where id = $1", [id]);
  expect(users.rows).toEqual([{ id }]);
});

test("visitors cannot run the cleanup through the API", async () => {
  const { client } = await newVisitor();

  for (const caller of [client, connect(inject("localBackend").publishableKey)]) {
    // @ts-expect-error -- The generated types only know the public functions.
    const inPublic = await caller.rpc("delete_expired_quick_checks");
    // @ts-expect-error -- The generated types only know the public schema.
    const inPrivate = await caller.schema("private").rpc("delete_expired_quick_checks");

    expect(inPublic.error?.code).toBe("PGRST202");
    expect(inPrivate.error?.code).toBe("PGRST106");
  }
});

test("one active job runs the cleanup daily at 03:17", async () => {
  const { rows } = await database.query(
    "select schedule, command, active from cron.job where command like '%delete_expired%'",
  );

  expect(rows).toEqual([{ schedule: "17 3 * * *", command: JOB, active: true }]);
});
