export const port = Number(process.env.CHAT_PORT ?? 4318);
export const browserOrigins = new Set(
  (process.env.CHAT_ALLOWED_ORIGINS ?? 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);
const nativeOrigins = new Set(['http://127.0.0.1:' + port, 'http://localhost:' + port, 'http://10.0.2.2:' + port, process.env.CHAT_PUBLIC_ORIGIN]);

export function allowedOrigin(origin: string | undefined) {
  return origin === undefined || browserOrigins.has(origin) || nativeOrigins.has(origin);
}
