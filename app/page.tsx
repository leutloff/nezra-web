import { connection } from "next/server";

import { listIndustries } from "../lib/backend/industries";
import { StartView } from "./start-view";

export default async function StartPage() {
  // Render per request: the industries live in the backend, not in the build.
  await connection();

  return <StartView industries={await listIndustries()} />;
}
