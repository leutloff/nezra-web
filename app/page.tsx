import { connection } from "next/server";

import { getDatabase } from "../lib/db/database";
import { listIndustries } from "../lib/industry";
import { StartView } from "./start-view";

export default async function StartPage() {
  // Render per request: the industries live in the database, not in the build.
  await connection();
  const industries = listIndustries(getDatabase());

  return <StartView industries={industries} />;
}
