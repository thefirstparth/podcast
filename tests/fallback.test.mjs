import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fallbackScript } from "../engine/fallback.mjs";
import { writeScript } from "../engine/writer.mjs";

const show = JSON.parse(readFileSync(new URL("../config/show.json", import.meta.url)));
const P = { made_at: "2026-11-28T05:00:00Z", tz: "Asia/Kolkata", words: 1000, max_words: 1400, skip_words: [], old_news: [], old_marks: {},
  items: [
    { id: "a", subject: "Real Madrid", line: "Real Madrid 4-1 Sevilla", mood: "elated", goals: ["30' Real Madrid: Arda Güler, assist Yan Diomande, 1-0", "37' Real Madrid: Kylian Mbappé, 2-0"], kind: "result" },
    { id: "b", subject: "Barcelona", line: "Paris Saint-Germain 4-2 Barcelona", mood: "gleeful", stance: "rival", kind: "result" },
    { id: "c", subject: "Carlos Alcaraz", line: "Nitto ATP Finals, Final: (2) Carlos Alcaraz (ESP) bt (1) Jannik Sinner (ITA) 6-4 6-3", mood: "elated", kind: "result" },
  ],
  running_order: [
    { id: "cold-open", items: ["a"] },
    { id: "die-hard", items: ["a", "c"], news: [{ subject: "Real Madrid", headline: "OFFICIAL: Brahim Díaz signs Real Madrid contract extension", text: { text: "Real Madrid and Brahim Díaz have agreed a new contract until 2031.The club said so on Friday." } }] },
    { id: "rival-watch", items: ["b"] },
    { id: "ahead", standing: [{ subject: "Max Verstappen", lines: ["Max Verstappen is 2nd in the championship on 304 points"] }],
      fixtures: [{ care: "die-hard", when: "2026-11-29T20:00:00Z", say: "tomorrow night, 1:30 am", what: "Barcelona v Real Madrid" }] },
    { id: "signoff" },
  ] };

test("the plain script: the day's facts, both hosts, the hello and the sign-off, nothing made up", () => {
  const T = fallbackScript(P, show), text = T.map(t => t.text).join(" ");
  assert.deepEqual([...new Set(T.map(t => t.speaker))].sort(), ["Dhruv", "Kylo"]);
  assert.equal(T[1].text, "Good morning, you are listening to Side Effects of Sports.");
  assert.equal(T.at(-1).text, show.signoff);
  assert.match(text, /Real Madrid 4-1 Sevilla\./); assert.match(text, /Arda Güler on 30 minutes, Kylian Mbappé on 37 minutes/);
  assert.match(text, /Nitto ATP Finals, Final: Carlos Alcaraz beat Jannik Sinner 6-4 6-3\./);
  assert.match(text, /^(?!.*OFFICIAL).*Brahim Díaz signs/); assert.match(text, /until 2031\. /);
  assert.ok(!/The club said so/.test(text), "one sentence of the story only");
  // the rival only in Rival Watch, or in a fixture against them
  assert.ok(T.filter(t => /Barcelona/.test(t.text)).every(t => ["rival-watch", "ahead"].includes(t.segment)));
});

test("a busy Gemini is waited out, then the plain script is used", async () => {
  const real = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls++; return { ok: false, status: 503, json: async () => ({ error: { message: "This model is currently experiencing high demand." } }) }; };
  try {
    const r = await writeScript(P, { show, profile: { rivals: [{ name: "Barcelona" }], listener: {} }, key: "k", cap: 4, patience: 200, pause: 20, log: () => {} });
    assert.ok(calls > 4, `busy answers do not use up the tries (${calls} requests)`);
    assert.equal(r.best.model, "code"); assert.ok(r.best.turns.length > 5);
  } finally { globalThis.fetch = real; }
});
