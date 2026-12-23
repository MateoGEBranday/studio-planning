// Entry page. Protected by the viewer-password middleware; this page reads the
// planning board HTML (originally designed as a self-contained artifact) and
// patches it to persist state through /api/state instead of localStorage.
import fs from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { isViewer } from "@/lib/auth";
import Planning from "./Planning";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function Page() {
  if (!isViewer()) redirect("/login?next=/");
  const file = path.join(process.cwd(), "src/app/_planning.html");
  const raw = await fs.readFile(file, "utf8");
  const html = patchForBackend(raw);
  return <Planning html={html} />;
}

// Rewrite the self-contained artifact's script so it loads from and writes to
// our /api/state endpoint. Each replacement targets a known fragment of the
// original script; keep these in sync when the planning UI changes.
function patchForBackend(html: string): string {
  let p = html;

  // 1) Replace the localStorage-based state init with a plain default. The
  //    remote state is loaded a few lines later by an await'd fetch.
  p = p.replace(
    /try \{ const s = localStorage\.getItem\(STORAGE_KEY\); state = s \? JSON\.parse\(s\) : JSON\.parse\(JSON\.stringify\(defaultState\)\); \}\s*catch\(e\) \{ state = JSON\.parse\(JSON\.stringify\(defaultState\)\); \}/,
    `state = JSON.parse(JSON.stringify(defaultState));`
  );

  // 2) Debounce the save() to POST to /api/state instead of writing localStorage.
  //    - 150ms debounce so typical edits coalesce but persist fast
  //    - saveNow() for immediate flush (create/delete), and a beforeunload
  //      beacon so a quick refresh doesn't drop a pending debounced save.
  p = p.replace(
    /function save\(\) \{ try \{ localStorage\.setItem\(STORAGE_KEY, JSON\.stringify\(state\)\); \} catch\(e\)\{\} \}/,
    `window.__clientId = window.__clientId || (Math.random().toString(36).slice(2) + Date.now().toString(36));
    function __serializeState() {
      // Only persist the fields that matter — drop history/future (local only)
      // so we never hit Upstash value-size limits even after many actions.
      return JSON.stringify({
        clients: state.clients,
        people: state.people,
        blocks: state.blocks,
        holidays: state.holidays,
        weekOffset: state.weekOffset,
        filters: state.filters,
      });
    }
    async function __postState(body) {
      try {
        const r = await fetch('/api/state', { method:'POST', headers:{'Content-Type':'application/json','x-client-id':window.__clientId}, credentials:'same-origin', body });
        if (!r.ok) { const t = await r.text().catch(()=>''); console.error('save failed', r.status, t); return false; }
        return true;
      } catch(e) { console.error('save network error', e); return false; }
    }
    let __saveTimer, __pendingBody = null, __lastSavedBody = null;
    function save() {
      if (window.__suppressSave) return;
      const body = __serializeState();
      // De-dupe: if the serialized state hasn't changed since the last save,
      // skip the network round-trip entirely. Prevents Ably echo loops.
      if (body === __lastSavedBody) return;
      __pendingBody = body;
      clearTimeout(__saveTimer);
      __saveTimer = setTimeout(() => {
        const b = __pendingBody; __pendingBody = null;
        __lastSavedBody = b;
        __postState(b);
      }, 150);
    }
    function saveNow() { clearTimeout(__saveTimer); const b = __serializeState(); __pendingBody = null; __lastSavedBody = b; return __postState(b); }
    function __flushPending() { if (!__pendingBody) return; try { navigator.sendBeacon('/api/state', new Blob([__pendingBody], { type:'application/json' })); } catch(e){} }
    window.addEventListener('beforeunload', __flushPending);
    window.addEventListener('pagehide', __flushPending);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') __flushPending(); });
    window.__saveNow = saveNow;`
  );

  // 3) Reset button: DELETE the remote state then reload.
  p = p.replace(
    `localStorage.removeItem(STORAGE_KEY); location.reload();`,
    `fetch('/api/state', { method:'DELETE', credentials:'same-origin' }).finally(() => location.reload());`
  );

  // 4) Make the IIFE async so we can await the initial remote fetch.
  p = p.replace(
    `(function() {\n  'use strict';`,
    `(async function() {\n  'use strict';`
  );

  // 5) Before calling render(), load remote state; after, poll every 10s so
  //    other viewers' changes show up without a page refresh. If any other
  //    viewer wrote the state, replace ours if the content differs.
  p = p.replace(
    `  render();\n})();`,
    `
  try {
    const r = await fetch('/api/state', { credentials: 'same-origin' });
    if (r.ok) {
      const { state: remote } = await r.json();
      if (remote && typeof remote === 'object') {
        if (remote.clients) state.clients = remote.clients;
        if (remote.people) state.people = remote.people;
        if (remote.blocks) {
          state.blocks = remote.blocks;
          state.blocks.forEach(b => { if (!b.team) b.team = [...(b.copy||[]), ...(b.design||[])]; delete b.copy; delete b.design; });
        }
        if (typeof remote.weekOffset === 'number') state.weekOffset = Math.max(0, remote.weekOffset);
        if (remote.filters) state.filters = remote.filters;
      }
    }
  } catch(e) {}
  render();
  // Realtime: subscribe to Ably "planning" channel. When any other viewer
  // writes, re-fetch state from Upstash and re-render. We ignore our own
  // echo by comparing the \`from\` client id, AND avoid the save→broadcast
  // feedback loop by suppressing save() during the triggered render.
  async function __pullAndRender() {
    try {
      const r = await fetch('/api/state', { credentials: 'same-origin' });
      if (!r.ok) return;
      const { state: remote } = await r.json();
      if (!remote || typeof remote !== 'object') return;
      if (remote.clients) state.clients = remote.clients;
      if (remote.people) state.people = remote.people;
      if (remote.blocks) state.blocks = remote.blocks;
      window.__suppressSave = true;
      try { render(); } finally { window.__suppressSave = false; }
    } catch(e) {}
  }
  (function connectAbly() {
    const s = document.createElement('script');
    s.src = 'https://cdn.ably.com/lib/ably.min-2.js';
    s.onload = async () => {
      try {
        const Ably = window.Ably;
        const client = new Ably.Realtime({
          authCallback: async (td, cb) => {
            try {
              const r = await fetch('/api/ably-token', { credentials: 'same-origin' });
              if (!r.ok) return cb('token fetch failed', null);
              const tr = await r.json();
              cb(null, tr);
            } catch(e){ cb(String(e), null); }
          },
        });
        const ch = client.channels.get('planning');
        ch.subscribe('state-updated', msg => {
          const from = msg && msg.data && msg.data.from;
          if (from && from === window.__clientId) return;
          __pullAndRender();
        });
      } catch(e) {}
    };
    document.head.appendChild(s);
  })();
  // Fallback: in case Ably ever misses a beat, also poll every 60s.
  setInterval(__pullAndRender, 60000);
})();`
  );

  return p;
}
