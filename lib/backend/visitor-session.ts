import { cookies } from "next/headers";

/** Long sessions are split into several cookies with a number at the end. */
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

/**
 * Whether the browser of the current request holds a visitor identity. Looks
 * only at the names of the cookies and sends no request, so the identity may
 * have expired.
 */
export async function hasVisitorSession(): Promise<boolean> {
  return (await cookies()).getAll().some(({ name }) => SESSION_COOKIE.test(name));
}
