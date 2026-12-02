# Royal Replenish Experts: web app

A private web app for talking to your vending advisory team:
- **Sidebar** with every agent from `.claude/agents/`: first name, role, personality (voice and working style) and model (Opus, Sonnet or Haiku).
- **Chat window** for talking to one expert. Their skills and knowledge folder are loaded automatically, including Jade's business card PDF and brochure image.
- **Ask the whole team**: **Morgan** (the orchestrator) picks up to 4 experts, runs them in parallel, and combines their reports into one answer. You can expand each expert's card to read their report.

Your Claude API key stays on Netlify. The browser only talks to Netlify Functions (`/api/chat`, `/api/plan`, `/api/synthesize`, and `/api/health` for the connection check). The functions add the key from the `ANTHROPIC_API_KEY` environment variable. A passcode (`APP_PASSCODE`) keeps strangers from using your key.

---

## Deploy to Netlify (step by step)

You need: a Netlify account (free tier is fine), access to the `EmLowe11/expertise` GitHub repo, and an Anthropic API key from https://platform.claude.com/settings/keys.

### 1. Import the repo
1. Sign in at https://app.netlify.com.
2. Click **Add new project → Import an existing project**.
3. Choose **GitHub**, authorize Netlify if asked, and pick **`EmLowe11/expertise`**.
4. Branch to deploy: **`main`**.
5. Leave all build settings as Netlify fills them in. The `netlify.toml` at the root of the repo already sets base `web`, build command `npm run build`, publish `dist`, functions `netlify/functions` and Node 22. **Don't deploy yet.** Add the environment variables first.

### 2. Add two environment variables
On the same screen, or later under **Project configuration → Environment variables → Add a variable**:

| Key | Value | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | your key (`sk-ant-…`) | Tick **"Contains secret values"**. Scope: at least **Functions**. |
| `APP_PASSCODE` | a passcode you choose, e.g. a long phrase | Required. The app refuses to run without it so nobody else can spend your API credits. |

Optional:

| Key | Default | What it does |
|---|---|---|
| `MAX_EFFORT` | `medium` | Upper limit on how hard the models think (`low`, `medium`, `high`). Lower is faster and cheaper. Raise it only if replies aren't getting cut off (see Limits). |

### 3. Deploy
Click **Deploy**. The build takes about a minute. The log should show `Built 21 agents from .claude/agents/` and then the Vite build.

### 4. Use it
1. Open your site URL (e.g. `https://your-site.netlify.app`).
2. Enter your **APP_PASSCODE**. It's saved in that browser only.
3. Pick **Ask the whole team**, or any expert in the sidebar, and start chatting. In an expert's chat, the **Ask the whole team** button next to **Send** sends your message through Morgan instead.

### 5. Keep it updated
Every push to `main` redeploys automatically. Agents, skills and knowledge files are read **at build time**, so:
- Add a document to `knowledge/<agent>/`, or edit an agent or skill, then push. The app picks it up on the next deploy.
- New agents in `.claude/agents/` appear in the sidebar automatically. Add them to an area in `scripts/build-agents.mjs`, otherwise they show under "Other".

If you change `ANTHROPIC_API_KEY` or `APP_PASSCODE`, trigger a redeploy (**Deploys → Trigger deploy → Deploy project**).

---

## How it works

```
Browser (React, no key) ──POST + passcode──▶ Netlify Function ──API key from env──▶ Claude API
                                               │
     single expert:  /api/chat (streamed) ─────┘
     whole team:     /api/plan → Morgan picks experts + briefs (JSON)
                     /api/chat × up to 4, in parallel (streamed reports)
                     /api/synthesize → Morgan's combined answer (streamed)
```

- **Build time** (`scripts/build-agents.mjs`): reads every `.claude/agents/*.md`, inlines each agent's preloaded skills from `.claude/skills/`, adds its knowledge text files, and packs PDFs and images (4 MB max each) as attachments. Prompts and knowledge go only into the function bundle. The browser gets just names, roles, personalities and models.
- **Models** come from each agent file: `opus` → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`. Opus and Sonnet calls use Anthropic's server-side refusal fallback (`fallbacks: "default"`). If a request is declined by a safety filter, the API retries it on a fallback model and the app notes that under the reply.
- **No tools in the web app:** agents can't browse, read files, send or book anything here. They answer from their prompt, skills and knowledge, and flag anything that needs checking.
- **Prompt caching** is on for each agent's system prompt and attachments, so follow-up questions cost less.
- **Chat history** is kept in your browser (`localStorage`). Use **Clear chat** to wipe a conversation.

## Limits and costs
- **Function time limit:** Netlify ends a function call after a fixed time; reports range from 10 to 60 seconds depending on plan. Replies stream, so text appears right away. A very long reply can still be cut off, and the app says so and keeps the partial text. If that happens often, set `MAX_EFFORT=low`, ask narrower questions, or check your plan's function timeout in Netlify.
- **Cost (rough):** a single-expert question is usually a few cents (Opus experts cost about twice as much as Sonnet). A whole-team question makes 3 to 6 calls, so it typically costs several times a single question. Set a monthly spend limit in the Claude Console to be safe.
- **Guardrails:** messages are limited to 8,000 characters, history to the last 30 messages, team runs to 4 experts, and each reply has a token cap.

## Local development (optional)
```bash
cd web
```
```bash
npm install
```
Run the offline checks: function bundling plus API tests against a fake local API, with no key and no cost:
```bash
npm run check
```
Build the site:
```bash
npm run build
```
To try it in a browser with the real functions, install the Netlify CLI, then run it from `web/` with `ANTHROPIC_API_KEY` and `APP_PASSCODE` set in your shell:
```bash
npm install -g netlify-cli
```
```bash
netlify dev
```

## Troubleshooting

**Start with "Check connection"** (bottom of the app). It shows which deploy is live, whether each variable is set, a safe fingerprint of the key in use (first 10 and last 4 characters, never the full key), and a free live test of the key against Anthropic.

### "The Anthropic API key was rejected"
Anthropic received a key and refused it. Fix it in this order:
0. **Is it really an API key?** Anthropic keys start with `sk-ant-api` and are about 100 characters long. A short value is usually a password or your passcode pasted into the wrong variable. `APP_PASSCODE` is your passcode; `ANTHROPIC_API_KEY` must be a key from the Claude Console.
1. **Redeploy after every variable change.** Netlify only applies environment-variable changes to new deploys; the live site keeps the old value. Go to **Deploys → Trigger deploy → Deploy project**, wait for **Published**, reload the app, and run **Check connection** again. The deploy ID should be different.
2. **Compare the last 4 characters** shown by Check connection with your key in the Claude Console (**Settings → API keys**). If they don't match, Netlify is still using an old or wrong key.
3. **Paste a fresh key.** Create a new key in the Console, then in Netlify go to **Project configuration → Environment variables → ANTHROPIC_API_KEY → Edit**. Paste only the key (starts with `sk-ant-api`, no quotes or spaces), tick **Contains secret values**, keep scope **Functions** (or All scopes), and make sure the value applies to **Production** (if you used "Different value for each deploy context", fill in Production). Save, then **redeploy** (step 1).
4. **Check the key is active.** In the Console, a deleted key, a key in a disabled workspace, or an organization without API access will all be rejected. Admin keys (`sk-ant-admin…`) don't work for chatting.
5. Still failing? Make sure the variable is set on **this site** (not only at the team level, or on another site), and that you're opening the production URL rather than an old deploy preview link.

The app already ignores spaces, line breaks and quotes around the key, and Check connection tells you if it found any.

| Other symptom | Fix |
|---|---|
| "Server is missing ANTHROPIC_API_KEY / APP_PASSCODE" | Add the variable in Netlify, then **Trigger deploy**. |
| "Wrong passcode" | Click **Change passcode** at the bottom and re-enter it. |
| "Your credit balance is too low" | Add credits or a payment method in the Claude Console (Billing). |
| Reply cut off / "server may have timed out" | Set `MAX_EFFORT=low`, ask a narrower question, or raise the function timeout on your plan. |
| "API not found" locally | `npm run dev` serves only the front end. Use `netlify dev` for the functions. |
| Build fails at "skill … not found" | An agent lists a skill that doesn't exist in `.claude/skills/`. Run the team validator: `python3 .claude/skills/agent-and-skill-authoring/scripts/validate_team.py`. |
