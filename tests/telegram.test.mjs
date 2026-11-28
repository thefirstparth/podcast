import test from "node:test";
import assert from "node:assert/strict";
import { tell } from "../engine/telegram.mjs";

test("Telegram: nothing sent and nothing fails without the secret", async () => {
  assert.deepEqual(await tell("hello", { token: "", chat: "" }), { sent: false, reason: "no TELEGRAM_BOT_TOKEN secret" });
});
test("Telegram: the message goes to the chat id, or to the bot's latest chat", async () => {
  const calls = [], real = globalThis.fetch;
  globalThis.fetch = async (url, opt = {}) => { calls.push({ url: String(url), body: opt.body ? JSON.parse(opt.body) : null }); return { ok: true, json: async () => ({ result: [{ message: { chat: { id: 42 } } }] }) }; };
  try {
    assert.deepEqual(await tell("out", { token: "T", chat: "7" }), { sent: true });
    assert.equal(calls.at(-1).body.chat_id, "7"); assert.equal(calls.at(-1).body.text, "out");
    assert.deepEqual(await tell("out", { token: "T", chat: "" }), { sent: true });
    assert.match(calls.at(-2).url, /getUpdates$/); assert.equal(calls.at(-1).body.chat_id, 42);
  } finally { globalThis.fetch = real; }
});
