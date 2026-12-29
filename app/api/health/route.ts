import { checkHealth } from "../../../lib/backend/health";

// Check the backend on every request, never during the build.
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return (await checkHealth())
    ? Response.json({ status: "ok" })
    : Response.json({ status: "error" }, { status: 503 });
}
