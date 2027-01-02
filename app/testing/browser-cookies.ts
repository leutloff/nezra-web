// Lets server code read and set the cookies of the browser, as in the real app.
// Use it in the jsdom environment with:
// vi.mock("next/headers", async () => (await import("./testing/browser-cookies")).headers);

export const headers = {
  cookies: async () => ({
    getAll: () => browserCookies(),
    set: (name: string, value: string, options: { maxAge?: number } = {}) => {
      document.cookie = `${name}=${value}; path=/; max-age=${options.maxAge ?? 3600}`;
    },
  }),
};

function browserCookies() {
  return document.cookie
    .split("; ")
    .filter(Boolean)
    .map((cookie) => {
      const separator = cookie.indexOf("=");
      return { name: cookie.slice(0, separator), value: cookie.slice(separator + 1) };
    });
}

/** Replaces all cookies and returns the ones of the previous browser. */
export function switchBrowser(cookies: string): string {
  const previous = document.cookie;
  for (const { name } of browserCookies()) document.cookie = `${name}=; path=/; max-age=0`;
  for (const cookie of cookies.split("; ").filter(Boolean)) {
    document.cookie = `${cookie}; path=/; max-age=3600`;
  }
  return previous;
}
