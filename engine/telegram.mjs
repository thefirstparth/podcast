// A Telegram message to the listener when the episode is out, or when a run could not make it (Parth, 28 Nov: "message
// me on Telegram when the episode is out; if it is not out, I should know"). The same bot as The House of 1400's: its
// token and chat id are the repository's Actions secrets TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID, which Parth adds
// himself. Without them nothing is sent and nothing fails. Without the chat id, the bot's latest chat is used (Telegram
// keeps a bot's incoming messages for a day, so send the bot a message first), as The House of 1400 does.
const API = "https://api.telegram.org/bot";

export async function tell(text, { token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID } = {}) {
  if (!token) return { sent: false, reason: "no TELEGRAM_BOT_TOKEN secret" };
  try {
    if (!chat) {
      const u = await (await fetch(`${API}${token}/getUpdates`, { signal: AbortSignal.timeout(15000) })).json().catch(() => ({}));
      chat = (u.result || []).map(x => (x.message || x.channel_post || x.my_chat_member)?.chat?.id).filter(Boolean).at(-1);
      if (!chat) return { sent: false, reason: "no TELEGRAM_CHAT_ID secret, and no recent message to the bot to find it from" };
    }
    const r = await fetch(`${API}${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(15000) });
    return r.ok ? { sent: true } : { sent: false, reason: `Telegram ${r.status}` };
  } catch (e) {
    // (the reason never carries the token: fetch errors name the host, not the path)
    return { sent: false, reason: `Telegram not reached (${String(e.message).replace(token, "…").slice(0, 80)})` };
  }
}

// from the workflow: node engine/telegram.mjs "the message"
if (import.meta.url === `file://${process.argv[1]}`) tell(process.argv.slice(2).join(" ")).then(r => console.log("telegram:", r.sent ? "sent" : r.reason));
