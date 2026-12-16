const TELEGRAM_API_BASE = 'https://api.telegram.org';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatDetails(details) {
  if (!details || typeof details !== 'object') return '';
  const entries = Object.entries(details).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (entries.length === 0) return '';
  return entries
    .map(([key, val]) => {
      const formattedVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
      return `• <b>${escapeHtml(key)}:</b> ${escapeHtml(formattedVal)}`;
    })
    .join('\n');
}

export async function sendTelegramMessage(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const rawChatIds = process.env.TELEGRAM_CHAT_ID || '';
  const chatIds = rawChatIds
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  if (!token || chatIds.length === 0) {
    return { ok: false, skipped: true, reason: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID' };
  }

  const results = await Promise.all(
    chatIds.map(async (chatId) => {
      try {
        const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          console.error(`[Telegram] Failed to send message to ${chatId}:`, data.description || res.statusText);
          return { chatId, ok: false, error: data.description || res.statusText };
        }

        return { chatId, ok: true, result: data.result };
      } catch (err) {
        console.error(`[Telegram] Network/send error for ${chatId}:`, err.message);
        return { chatId, ok: false, error: err.message };
      }
    })
  );

  return { ok: results.every((r) => r.ok), results };
}

export async function notifySystemActivity({
  adminEmail = 'system',
  action,
  targetType,
  targetId = '',
  details = {},
}) {
  const timestamp = new Date().toLocaleString('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    hour12: false,
  });

  const lines = [
    `🔔 <b>EMSCV System Event</b>`,
    `<b>Action:</b> ${escapeHtml(action)}`,
    `<b>Target:</b> ${escapeHtml(targetType)}`,
    `<b>By:</b> ${escapeHtml(adminEmail)}`,
    `<b>Time:</b> ${escapeHtml(timestamp)} (ICT)`,
  ];

  const detailsBlock = formatDetails(details);
  if (detailsBlock) {
    lines.push('', detailsBlock);
  }

  return sendTelegramMessage(lines.join('\n'));
}
