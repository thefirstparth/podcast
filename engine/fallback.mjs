// The plain script, written by code from the pack, for a day when no Gemini writer can write (Parth, 28 Nov: "build it";
// as The House of 1400's podcast has since 26 Nov). Every word comes from the facts the writer would have had: each
// result, the stories (headline and first sentence), where things stand, the fixtures, the sign-off; Kylo and Dhruv
// take turns. It sounds like a bulletin, not a conversation, so a later run the same day tries the writers again and
// replaces it with one Gemini wrote (engine/episode.mjs). It is voiced by the same Gemini voices, with the same checks.

// a result or headline as it is said: no seeds or country codes, "bt" and "wkts" in words, no outlet after a dash
const tidy = s => String(s || "")
  .replace(/^(?:[A-Z]{3,}|Watch|Breaking|Official|Exclusive|Confirmed|Report|Video)\s*[:|-]\s*/i, "").replace(/["“”‘’']/g, (q, i, str) => (/\w/.test(str[i - 1] || "") && /\w/.test(str[i + 1] || "") ? "'" : ""))
  .replace(/\s*\((?:\d{1,2}|[A-Z]{3}|WC|Q|LL|PR|SE)\)/g, "")
  .replace(/\bbt\b/g, "beat").replace(/\bwkts?\b/g, "wickets").replace(/\bwkt\b/g, "wicket")
  .replace(/\s+v\s+/g, " against ")
  .replace(/\s+[-–|]\s+[A-Z][\w .&']{1,40}$/, "")
  .replace(/^Regular Season:\s*/i, "").replace(/^Preseason:\s*/i, "")
  .replace(/\s+/g, " ").trim().replace(/[.!?]*$/, ".");
// (the first sentence, also where a page runs two together: "...New Zealand.The 39-year-old")
const firstSentence = t => (String(t || "").match(/^.{30,400}?[.!?](?=\s|$|["“”']?[A-Z])/) || [""])[0].replace(/["“”]/g, "").trim();
const greeting = (made, tz) => { const h = Number(new Date(made).toLocaleString("en-GB", { timeZone: tz || "Asia/Kolkata", hour: "2-digit", hour12: false })); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
// a short reaction for the fan, by the result's mood: words only, never a fact
const REACT = { elated: "What a result.", happy: "Good, that is a good one.", relieved: "Phew. Got there.", proud: "Proud of that one.", nervous: "Nervy.",
  frustrated: "Frustrating.", gutted: "That one hurts.", angry: "Not good enough.", heartbroken: "Hard to take.", gleeful: "Love to see it.", smug: "Can't say I'm sad.", neutral: "Noted." };
const goalsOf = i => (i.goals || []).map(g => g.match(/^(\d+)'[^:]*:\s*([^,(]+)/)).filter(Boolean).slice(0, 5).map(([, min, who]) => `${who.trim()} on ${min} minutes`);

export function fallbackScript(P, show) {
  const fan = show.hosts.find(h => h.role === "fan")?.id || show.hosts[0].id, anchor = show.hosts.find(h => h.role === "anchor")?.id || show.hosts[1].id;
  const turns = [], say = (speaker, segment, mood, text) => { if (text && /[a-z]/i.test(text)) turns.push({ speaker, segment, mood: mood || "neutral", text }); };
  const item = id => P.items.find(i => i.id === id), seg = id => P.running_order.find(s => s.id === id);
  // cold open: the biggest result, or what it opens on; then the hello
  const open = seg("cold-open"), top = (open?.items || []).map(item).find(Boolean);
  if (top) say(fan, "cold-open", top.mood, tidy(top.line));
  else if (open?.teaser?.headline) say(fan, "cold-open", "neutral", tidy(open.teaser.headline));
  else if (open?.teaser?.fixture) say(fan, "cold-open", "nervous", `${tidy(open.teaser.fixture).replace(/\.$/, "")}, ${open.teaser.when}.`);
  say(anchor, "cold-open", "happy", `${greeting(P.made_at, P.tz)}, you are listening to ${show.title}.`);
  // results and stories, segment by segment, the anchor telling and the fan reacting
  const stories = (id, list) => list.forEach((n, k) => { const who = k % 2 ? fan : anchor; say(who, id, n.mood, tidy(n.headline)); say(who === fan ? anchor : fan, id, "neutral", firstSentence(n.text?.text)); });
  for (const id of ["die-hard", "rival-watch", "follow"]) {
    const s = seg(id);
    if (!s) continue;
    for (const i of (s.items || []).map(item).filter(Boolean)) {
      say(id === "rival-watch" ? fan : anchor, id, i.mood, tidy(i.line));
      const g = goalsOf(i);
      if (g.length && id !== "rival-watch") say(anchor, id, "neutral", `The goals: ${g.join(", ")}.`);
      if (i.table?.rows?.length && id === "die-hard") say(anchor, id, "neutral", `In the table: ${i.table.rows.slice(0, 4).map(r => `${r.team} ${r.points}`).join(", ")}.`);
      if (id !== "rival-watch") say(fan, id, i.mood, REACT[i.mood] || REACT.neutral);
    }
    stories(id, s.news || []);
  }
  const around = seg("around");
  (around?.elsewhere || []).forEach((c, k) => say(k % 2 ? fan : anchor, "around", "neutral", tidy(c.line)));
  // where things stand, then the fixtures, shared, the later ones in one line
  const ahead = seg("ahead");
  for (const x of ahead?.standing || []) for (const line of x.lines) say(anchor, "ahead", "neutral", tidy(line));
  const fx = ahead?.fixtures || [], soon = f => f.care === "die-hard" || Date.parse(f.when) - Date.parse(P.made_at) < 4 * 864e5;
  fx.filter(soon).forEach((f, k) => say(k % 2 ? fan : anchor, "ahead", "neutral", `${f.say.charAt(0).toUpperCase()}${f.say.slice(1)}: ${tidy(f.what)}`));
  const later = fx.filter(f => !soon(f));
  if (later.length) say(fan, "ahead", "neutral", `Later: ${later.map(f => `${tidy(f.what).replace(/\.$/, "")}, ${String(f.say).split(",")[0]}`).join("; ")}.`);
  say(anchor, "signoff", "warm", show.signoff);
  return turns;
}
