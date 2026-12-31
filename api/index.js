
const crypto = require("crypto");
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}
function newSalt() { return crypto.randomBytes(16).toString("hex"); }
function sha256(s) { return crypto.createHash("sha256").update(s).digest("hex"); }
function sign(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return body + "." + sig;
}
function verify(token, secret) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const expect = crypto.createHmac("sha256", secret).update(parts[0]).digest("base64url");
  if (expect.length !== parts[1].length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expect), Buffer.from(parts[1]))) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], "base64url").toString());
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch (e) { return null; }
}
function userToken(userId) {
  return sign({ uid: userId, role: "user", exp: Date.now() + 90*24*3600*1000 },
              process.env.JWT_SECRET || "dev-secret-change-me");
}
function adminToken() {
  return sign({ role: "admin", exp: Date.now() + 7*24*3600*1000 },
              process.env.ADMIN_SECRET || "dev-admin-secret-change-me");
}
function authUser(req) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const p = verify(t, process.env.JWT_SECRET || "dev-secret-change-me");
  return p && p.role === "user" ? p : null;
}
function authAdmin(req) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const p = verify(t, process.env.ADMIN_SECRET || "dev-admin-secret-change-me");
  return p && p.role === "admin" ? p : null;
}
module.exports = { hashPassword, newSalt, sha256, userToken, adminToken, authUser, authAdmin };
