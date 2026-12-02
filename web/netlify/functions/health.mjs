// POST /api/health: diagnose the setup without spending tokens.
// Reports which deploy is live, whether ANTHROPIC_API_KEY / APP_PASSCODE are set,
// a safe fingerprint of the key (never the key itself), and a free live check
// (listing models) to see whether Anthropic accepts the key.
import Anthropic from "@anthropic-ai/sdk";
import crypto from "node:crypto";
import { json, readApiKey, keyFingerprint, looksLikeAnthropicKey, client } from "../lib/core.mjs";

const env = (k) => globalThis.Netlify?.env?.get?.(k) ?? process.env[k];

export default async (req, context) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  const deploy = { id: context?.deploy?.id ?? env("DEPLOY_ID") ?? null, context: context?.deploy?.context ?? env("CONTEXT") ?? null, site: context?.site?.url ?? env("URL") ?? null };

  const expected = env("APP_PASSCODE");
  if (!expected) return json(200, { ok: false, deploy, checks: [{ ok: false, label: "APP_PASSCODE", detail: "Not set for this deploy. Add it in Netlify → Environment variables, then redeploy." }] });
  const given = req.headers.get("x-app-passcode") ?? "";
  const same = crypto.timingSafeEqual(crypto.createHash("sha256").update(given).digest(), crypto.createHash("sha256").update(expected).digest());
  if (!same) return json(401, { error: "Wrong passcode." });

  const checks = [{ ok: true, label: "APP_PASSCODE", detail: "Set, and your passcode matches." }];
  const { key, raw, issues } = readApiKey();
  if (raw == null || !key) {
    checks.push({ ok: false, label: "ANTHROPIC_API_KEY", detail: "Not set for this deploy. Add it (scope: Functions), then redeploy." });
    return json(200, { ok: false, deploy, checks });
  }
  const shapeOk = looksLikeAnthropicKey(key);
  checks.push({
    ok: shapeOk,
    label: "ANTHROPIC_API_KEY format",
    detail: `In use: ${keyFingerprint(key)}.` +
      (issues.length ? ` Note: the saved value ${issues.join("; ")}.` : "") +
      (key.startsWith("sk-ant-admin") ? " This is an Admin key. Use a regular API key (sk-ant-api…) instead." : "") +
      (!shapeOk ? " It may be a password or passcode pasted into the wrong variable. Create a key in the Claude Console and paste it here." : "") +
      " Compare the last 4 characters with the key in the Claude Console (Settings → API keys).",
  });

  if (!shapeOk) {
    checks.push({ ok: false, label: "Anthropic accepts the key", detail: "Skipped: the value isn't an Anthropic API key, so it wasn't sent to Anthropic." });
    return json(200, { ok: false, deploy, checks });
  }
  // Free live check: listing models uses no tokens.
  try {
    const page = await client().models.list({ limit: 1 });
    checks.push({ ok: true, label: "Anthropic accepts the key", detail: `Live check passed (models visible: ${page.data?.length ? "yes" : "none"}).` });
  } catch (e) {
    const status = e?.status ?? "network";
    const msg = e?.error?.error?.message ?? e?.message ?? String(e);
    const hint = e instanceof Anthropic.AuthenticationError
      ? "Anthropic rejected this key: it may be mistyped, deleted, or from a disabled workspace. Create a new key in the Claude Console, paste it into Netlify, then redeploy."
      : e instanceof Anthropic.PermissionDeniedError ? "The key is valid but not allowed to list models in its workspace."
      : "Couldn't reach Anthropic from the function. Try again in a minute.";
    checks.push({ ok: false, label: "Anthropic accepts the key", detail: `${hint} (status ${status}: ${msg})` });
  }
  return json(200, { ok: checks.every((c) => c.ok), deploy, checks });
};

export const config = { path: "/api/health" };
