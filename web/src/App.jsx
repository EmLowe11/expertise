import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import roster from "./generated/agents.json";
import { ApiError, checkHealth, getPasscode, planTeam, setPasscode, streamPost } from "./api.js";

const TEAM = "team";
const STORE = "rr-chats-v1";
const byId = Object.fromEntries(roster.agents.map((a) => [a.id, a]));
const orchestrator = byId[roster.orchestrator];

function loadChats() {
  try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch { return {}; }
}
function saveChats(chats) {
  try { localStorage.setItem(STORE, JSON.stringify(chats)); } catch { /* storage full or blocked */ }
}

function Markdown({ children }) {
  return <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children || ""}</ReactMarkdown></div>;
}

function ModelBadge({ agent }) {
  return <span className={`badge model-${agent.model}`} title={agent.modelId}>{agent.modelLabel}</span>;
}

function Avatar({ agent, team }) {
  const letter = team ? "★" : agent.persona[0];
  return <span className={`avatar c-${team ? "team" : agent.color || "none"}`} aria-hidden="true">{letter}</span>;
}

// ---------- Sidebar ----------
function Sidebar({ selected, onSelect, open, onClose }) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const visible = roster.agents.filter((a) => !a.isOrchestrator && (!q || [a.persona, a.title, a.voice, a.style, a.id].join(" ").toLowerCase().includes(q)));
  return (
    <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Experts">
      <div className="brand">
        <span className="crown" aria-hidden="true">♛</span>
        <div>
          <div className="brand-name">Royal Replenish</div>
          <div className="brand-sub">Expert team · {roster.agents.length} agents</div>
        </div>
        <button className="icon-btn only-mobile" onClick={onClose} aria-label="Close menu">✕</button>
      </div>

      <button className={`agent team-entry ${selected === TEAM ? "active" : ""}`} onClick={() => onSelect(TEAM)}>
        <Avatar team />
        <span className="agent-text">
          <span className="agent-name">Ask the whole team</span>
          <span className="agent-title">{orchestrator.persona} picks the experts and combines their answers</span>
        </span>
        <ModelBadge agent={orchestrator} />
      </button>

      <input className="search" placeholder="Search experts…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Search experts" />

      <nav className="agent-list">
        {roster.areas.map((area) => {
          const items = visible.filter((a) => a.area === area);
          if (!items.length) return null;
          return (
            <section key={area}>
              <h3 className="area">{area}</h3>
              {items.map((a) => (
                <button key={a.id} className={`agent ${selected === a.id ? "active" : ""}`} onClick={() => onSelect(a.id)} title={`${a.persona}: ${a.title}\nVoice: ${a.voice}\nWorking style: ${a.style}`}>
                  <Avatar agent={a} />
                  <span className="agent-text">
                    <span className="agent-name">{a.persona} <span className="agent-role">· {a.title}</span></span>
                    <span className="agent-title">{a.voice}</span>
                  </span>
                  <ModelBadge agent={a} />
                </button>
              ))}
            </section>
          );
        })}
      </nav>
    </aside>
  );
}

// ---------- Header ----------
function ChatHeader({ selected, onClear, onMenu, hasMessages }) {
  const a = selected === TEAM ? orchestrator : byId[selected];
  const team = selected === TEAM;
  return (
    <header className="chat-header">
      <button className="icon-btn only-mobile" onClick={onMenu} aria-label="Open experts menu">☰</button>
      <Avatar agent={a} team={team} />
      <div className="who">
        <div className="who-name">
          {team ? "The whole team" : a.persona} <span className="who-title">{team ? `via ${a.persona}, ${a.title}` : a.title}</span> <ModelBadge agent={a} />
        </div>
        <div className="who-detail">
          {team
            ? "Morgan reads your question, brings in the right experts (up to 4), runs them in parallel and returns one combined answer."
            : <><b>Voice:</b> {a.voice} <b>Working style:</b> {a.style}</>}
        </div>
      </div>
      {hasMessages && <button className="ghost-btn" onClick={onClear}>Clear chat</button>}
    </header>
  );
}

// ---------- Messages ----------
function TeamRun({ run }) {
  return (
    <div className="team-run">
      <div className={`step ${run.stage === "planning" ? "live" : ""}`}>
        <b>{orchestrator.persona}</b> {run.stage === "planning" ? "is choosing the experts…" : run.summary || "picked the experts."}
      </div>
      {run.experts?.length > 0 && (
        <div className="expert-grid">
          {run.experts.map((e) => {
            const a = byId[e.id];
            return (
              <details key={e.id} className={`expert-card ${e.status}`}>
                <summary>
                  <Avatar agent={a} />
                  <span><b>{a.persona}</b> <span className="muted">{a.title}</span></span>
                  <span className={`status ${e.status}`}>{e.status === "working" ? "working…" : e.status === "done" ? "done" : "failed"}</span>
                </summary>
                <div className="brief"><b>Brief from {orchestrator.persona}:</b> {e.brief}</div>
                {e.error && <div className="error-text">{e.error}</div>}
                <Markdown>{e.text}</Markdown>
              </details>
            );
          })}
        </div>
      )}
      {(run.stage === "combining" || run.stage === "done") && (
        <div className="final">
          <div className="final-label">Combined answer from {orchestrator.persona}{run.stage === "combining" ? "…" : ""}</div>
          <Markdown>{run.final}</Markdown>
        </div>
      )}
      {run.error && <div className="error-text">{run.error}</div>}
    </div>
  );
}

function Message({ m, agent }) {
  if (m.role === "user") return <div className="msg user"><div className="bubble">{m.content}</div></div>;
  return (
    <div className="msg assistant">
      <Avatar agent={agent} team={!!m.team} />
      <div className="bubble">
        {m.team ? <TeamRun run={m.team} /> : <Markdown>{m.content}</Markdown>}
        {m.pending && !m.team && !m.content && <span className="typing">thinking…</span>}
        {m.error && <div className="error-text">{m.error}</div>}
        {m.meta && <div className="meta">{m.meta}</div>}
      </div>
    </div>
  );
}

function Welcome({ selected, onPick }) {
  const team = selected === TEAM;
  const a = team ? orchestrator : byId[selected];
  const examples = team
    ? ["Should I take a warehouse near the Sanford airport at 10% commission?", "Give me a 30-day launch plan for my first 2 machines on a $6,000 budget.", "What are the 5 biggest things I'm not thinking about before launching?"]
    : [`Introduce yourself. How can you help Royal Replenish?`, `What's the first thing I should do in your area this week?`];
  return (
    <div className="welcome">
      <h2>{team ? "Ask the whole team" : `Chat with ${a.persona}`}</h2>
      <p className="muted">{team ? "One question. The right experts. One combined answer." : a.description}</p>
      {!team && a.knowledgeFiles?.length > 0 && <p className="muted small">Knowledge loaded: {a.knowledgeFiles.map((f) => f.split("/").pop()).join(", ")}</p>}
      <div className="examples">{examples.map((ex) => <button key={ex} onClick={() => onPick(ex)}>{ex}</button>)}</div>
    </div>
  );
}

// ---------- Passcode ----------
function PasscodeDialog({ onSave, reason }) {
  const [v, setV] = useState("");
  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSave(v.trim()); }}>
        <h2>Enter your app passcode</h2>
        <p className="muted">{reason || "This keeps strangers from using your Claude API key. It's the APP_PASSCODE you set in Netlify."}</p>
        <input type="password" autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="Passcode" aria-label="Passcode" />
        <button className="primary" type="submit">Continue</button>
      </form>
    </div>
  );
}

// ---------- Connection check ----------
function HealthDialog({ onClose }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    checkHealth().then((r) => setState({ result: r }), (e) => setState({ error: e.message }));
  }, []);
  const r = state.result;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal health" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Connection check">
        <h2>Connection check</h2>
        {state.loading && <p className="muted">Checking your Netlify setup and API key…</p>}
        {state.error && <p className="error-text">{state.error}</p>}
        {r && (
          <>
            <p className={r.ok ? "ok-text" : "error-text"}><b>{r.ok ? "Everything looks good." : "Something needs fixing:"}</b></p>
            <ul className="checks">
              {r.checks.map((c) => <li key={c.label}><span className={c.ok ? "ok-text" : "error-text"}>{c.ok ? "✓" : "✗"}</span> <b>{c.label}:</b> {c.detail}</li>)}
            </ul>
            <p className="muted small">Live deploy: {r.deploy?.id || "unknown"}{r.deploy?.context ? ` (${r.deploy.context})` : ""}. After changing a variable in Netlify, trigger a new deploy, then run this check again: the deploy ID should change.</p>
          </>
        )}
        <button className="primary" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ---------- App ----------
export default function App() {
  const [selected, setSelected] = useState(TEAM);
  const [chats, setChats] = useState(loadChats);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [needPass, setNeedPass] = useState(() => !getPasscode());
  const [passReason, setPassReason] = useState("");
  const [showHealth, setShowHealth] = useState(false);
  const endRef = useRef(null);
  const abortRef = useRef(null);

  const messages = chats[selected] || [];
  const agent = selected === TEAM ? orchestrator : byId[selected];

  useEffect(() => { saveChats(chats); }, [chats]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  const update = (key, fn) => setChats((c) => ({ ...c, [key]: fn(c[key] || []) }));
  const patchLast = (key, patch) => update(key, (list) => {
    const copy = [...list];
    const last = copy[copy.length - 1];
    copy[copy.length - 1] = { ...last, ...(typeof patch === "function" ? patch(last) : patch) };
    return copy;
  });

  function handleAuth(e) {
    if (e instanceof ApiError && e.status === 401) { setPasscode(""); setPassReason("That passcode didn't work. Try again."); setNeedPass(true); return true; }
    return false;
  }

  async function askOne(key, text, history) {
    update(key, (l) => [...l, { role: "user", content: text }, { role: "assistant", content: "", pending: true }]);
    const msgs = [...history.filter((m) => !m.team && !m.error && m.content).map(({ role, content }) => ({ role, content })), { role: "user", content: text }];
    try {
      const { done } = await streamPost("/api/chat", { agentId: key, messages: msgs }, (t) => patchLast(key, { content: t }), abortRef.current.signal);
      const extra = [done.fallbackFrom ? `answered by fallback model ${done.model}` : null, done.truncated ? "reply hit the length limit" : null].filter(Boolean).join(" · ");
      patchLast(key, { pending: false, meta: extra || null });
    } catch (e) {
      if (!handleAuth(e)) patchLast(key, { pending: false, error: e.name === "AbortError" ? "Stopped." : e.message });
    }
  }

  async function askTeam(text, history) {
    const key = TEAM;
    update(key, (l) => [...l, { role: "user", content: text }, { role: "assistant", team: { stage: "planning", experts: [], final: "" }, pending: true }]);
    const setRun = (fn) => patchLast(key, (last) => ({ team: fn(last.team) }));
    const context = history.slice(-6).map((m) => m.role === "user" ? `Owner: ${m.content}` : `Team answer: ${m.team?.final || m.content || ""}`).join("\n\n");
    const signal = abortRef.current.signal;
    try {
      const plan = await planTeam(text, context, signal);
      setRun((r) => ({ ...r, stage: "experts", summary: plan.summary, experts: plan.experts.map((e) => ({ ...e, status: "working", text: "" })) }));
      const results = await Promise.all(plan.experts.map(async (e) => {
        try {
          const { text: out } = await streamPost("/api/chat", { agentId: e.id, brief: true, messages: [{ role: "user", content: e.brief }] },
            (t) => setRun((r) => ({ ...r, experts: r.experts.map((x) => (x.id === e.id ? { ...x, text: t } : x)) })), signal);
          setRun((r) => ({ ...r, experts: r.experts.map((x) => (x.id === e.id ? { ...x, status: "done" } : x)) }));
          return { id: e.id, text: out };
        } catch (err) {
          if (err.status === 401) throw err;
          setRun((r) => ({ ...r, experts: r.experts.map((x) => (x.id === e.id ? { ...x, status: "failed", error: err.message } : x)) }));
          return { id: e.id, text: `(This expert's report failed: ${err.message})` };
        }
      }));
      setRun((r) => ({ ...r, stage: "combining" }));
      await streamPost("/api/synthesize", { question: text, reports: results }, (t) => setRun((r) => ({ ...r, final: t })), signal);
      setRun((r) => ({ ...r, stage: "done" }));
      patchLast(key, { pending: false });
    } catch (e) {
      if (!handleAuth(e)) setRun((r) => ({ ...r, stage: r.final ? "done" : r.stage, error: e.name === "AbortError" ? "Stopped." : e.message }));
      patchLast(key, { pending: false });
    }
  }

  async function send(textArg, forceTeam = false) {
    const text = (textArg ?? input).trim();
    if (!text || busy) return;
    if (!getPasscode()) { setNeedPass(true); return; }
    setInput("");
    setBusy(true);
    abortRef.current = new AbortController();
    try {
      if (forceTeam || selected === TEAM) {
        if (selected !== TEAM) setSelected(TEAM);
        await askTeam(text, chats[TEAM] || []);
      } else {
        await askOne(selected, text, messages);
      }
    } finally {
      setBusy(false);
    }
  }

  const placeholder = useMemo(() => selected === TEAM ? "Ask the whole team…" : `Message ${agent.persona}…`, [selected, agent]);

  return (
    <div className="app">
      <Sidebar selected={selected} open={menuOpen} onClose={() => setMenuOpen(false)} onSelect={(id) => { setSelected(id); setMenuOpen(false); }} />
      {menuOpen && <div className="scrim only-mobile" onClick={() => setMenuOpen(false)} />}
      <main className="chat">
        <ChatHeader selected={selected} hasMessages={messages.length > 0} onMenu={() => setMenuOpen(true)}
          onClear={() => { if (confirm("Clear this conversation?")) update(selected, () => []); }} />
        <div className="messages" aria-live="polite">
          {messages.length === 0 ? <Welcome selected={selected} onPick={(t) => setInput(t)} /> : messages.map((m, i) => <Message key={i} m={m} agent={agent} />)}
          <div ref={endRef} />
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder={placeholder} rows={2}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} aria-label="Your message" />
          <div className="composer-actions">
            {busy
              ? <button type="button" className="ghost-btn" onClick={() => abortRef.current?.abort()}>Stop</button>
              : <>
                  {selected !== TEAM && <button type="button" className="ghost-btn" disabled={!input.trim()} onClick={() => send(undefined, true)} title="Send this question through Morgan to the whole team">Ask the whole team</button>}
                  <button type="submit" className="primary" disabled={!input.trim()}>Send</button>
                </>}
          </div>
        </form>
        <footer className="foot muted small">
          Answers are AI-generated advice, not legal, tax or financial advice. Nothing is sent, booked or bought from this app.{" "}
          <button className="link" onClick={() => setShowHealth(true)}>Check connection</button>{" · "}
          <button className="link" onClick={() => { setPasscode(""); setPassReason(""); setNeedPass(true); }}>Change passcode</button>
        </footer>
      </main>
      {showHealth && !needPass && <HealthDialog onClose={() => setShowHealth(false)} />}
      {needPass && <PasscodeDialog reason={passReason} onSave={(v) => { setPasscode(v); setNeedPass(false); setPassReason(""); }} />}
    </div>
  );
}
