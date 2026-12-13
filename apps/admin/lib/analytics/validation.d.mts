export type AnalyticsPayload = { siteId: string; eventId: string; visitorId: string; sessionId: string; path: string; title: string | null; referrerHost: string | null; deviceType: string };
export function validatePayload(value: unknown): AnalyticsPayload | null;
export function originAllowed(origin: string, domain: string): boolean;
