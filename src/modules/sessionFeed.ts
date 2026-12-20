import { api } from "../api";

let session: string | undefined;

export function loadSessionFeed(
  after?: number,
  signal?: AbortSignal,
  next = false,
) {
  if (!session) {
    const saved = sessionStorage.getItem("system-components.feed-session");
    session =
      saved && /^[0-9a-f]{32}$/.test(saved)
        ? saved
        : Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
            byte.toString(16).padStart(2, "0"),
          ).join("");
    sessionStorage.setItem("system-components.feed-session", session);
  }
  return api.systemComponents.systemComponentsFeed(
    { session, after, next },
    signal,
  );
}
