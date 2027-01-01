import { connection } from "next/server";

import { listIndustries } from "../lib/backend/industries";
import { hasVisitorSession } from "../lib/backend/visitor-session";
import { StartView } from "./start-view";

export default async function StartPage() {
  // Render per request: the industries live in the backend, not in the build.
  await connection();

  const [industries, mayHaveCheck] = await Promise.all([listIndustries(), hasVisitorSession()]);
  return <StartView industries={industries} mayHaveCheck={mayHaveCheck} />;
}
