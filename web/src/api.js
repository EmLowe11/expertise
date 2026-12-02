// Browser-side API helpers. The browser never sees the Anthropic API key. It only sends
// an app passcode to the Netlify Functions, which hold the key server-side.
const KEY = "rr-passcode";

export function getPasscode() {
  try { return localStorage.getItem(KEY) || ""; } catch { return ""; }
}
export function setPasscode(v) {
  try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* private mode */ }
}

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function post(path, body, signal) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-app-passcode": getPasscode() },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status}).`;
    try { msg = (await res.json()).error || msg; } catch { /* not JSON */ }
    if (res.status === 404 && path.startsWith("/api/")) msg = "API not found. If running locally, use `netlify dev` (see web/README.md).";
    throw new ApiError(res.status, msg);
  }
  return res;
}

/** POST and read a newline-delimited JSON stream. onDelta(fullTextSoFar). Resolves to { text, done }. */
export async function streamPost(path, body, onDelta, signal) {
  const res = await post(path, body, signal);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", text = "", done = null, error = null;
  const handle = (line) => {
    if (!line.trim()) return;
    let evt;
    try { evt = JSON.parse(line); } catch { return; }
    if (evt.type === "delta") { text += evt.text; onDelta(text); }
    else if (evt.type === "done") done = evt;
    else if (evt.type === "error") error = evt.message;
  };
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 1); }
  }
  handle(buf);
  if (error) throw new ApiError(500, error);
  if (!done) throw new ApiError(504, text ? "The reply was cut off (the server time limit may have been reached). The partial answer is shown." : "No reply received (the server may have timed out). Try again, or ask a narrower question.");
  return { text, done };
}

export async function planTeam(question, context, signal) {
  const res = await post("/api/plan", { question, context }, signal);
  return res.json();
}

/** Run the server-side setup check (no tokens used). */
export async function checkHealth() {
  const res = await post("/api/health", {});
  return res.json();
}
