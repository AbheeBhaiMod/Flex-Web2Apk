
const { neon } = require("@neondatabase/serverless");
let _sql = null, _ready = null;
function sql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL set nahi hai (Vercel Environment Variables check karo)");
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}
async function ensureSchema() {
  if (_ready) return _ready;
  const q = sql();
  _ready = (async () => {
    await q`CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '', pass_hash TEXT NOT NULL, salt TEXT NOT NULL,
      blocked BOOLEAN DEFAULT FALSE, premium_until TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT now())`;
    await q`CREATE TABLE IF NOT EXISTS builds (
      id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id) ON DELETE CASCADE,
      app_name TEXT, package_name TEXT, build_type TEXT,
      created_at TIMESTAMPTZ DEFAULT now())`;
    await q`CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id) ON DELETE CASCADE,
      plan TEXT NOT NULL, amount INT NOT NULL, proof_base64 TEXT,
      status TEXT DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT now(),
      decided_at TIMESTAMPTZ)`;
    await q`CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY, value TEXT NOT NULL)`;
    const defaults = {
      jazzcash_number: "0314745XXXX",
      jazzcash_name: "Kausar Sultan",
      monthly_price: "500",
      yearly_price: "3000",
      free_build_limit: "5"
    };
    for (const [k, v] of Object.entries(defaults)) {
      await q`INSERT INTO settings(key,value) VALUES(${k},${v})
              ON CONFLICT(key) DO NOTHING`;
    }
  })();
  return _ready;
}
async function getSettings() {
  const q = sql();
  const rows = await q`SELECT key,value FROM settings`;
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}
module.exports = { sql, ensureSchema, getSettings };
