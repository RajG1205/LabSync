/**
 * Returns the client address supplied by the trusted reverse proxy.
 *
 * Do not read the left-most x-forwarded-for value: clients can often inject
 * that header themselves. Configure the hosting proxy to overwrite
 * x-real-ip. If no trusted address is supplied, use a shared fallback key
 * rather than trusting an unverified client-provided value.
 */
export function getTrustedClientAddress(request: Request | undefined): string {
  const value = request?.headers.get("x-real-ip")?.trim();
  if (!value || value.length > 64 || /[\\r\\n,]/.test(value)) return "unknown";
  return value;
}
