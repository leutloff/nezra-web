const LOOPBACK_HOSTS = ["127.0.0.1", "localhost", "[::1]"];

/** Whether the URL points at this machine, so that tests may write to it. */
export function isLoopbackUrl(url: string): boolean {
  return URL.canParse(url) && LOOPBACK_HOSTS.includes(new URL(url).hostname);
}
