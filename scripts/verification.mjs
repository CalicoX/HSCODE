import { randomBytes, randomInt } from "node:crypto"
import captcha from "svg-captcha"

const sessionLife = 30 * 60_000
const challengeLife = 2 * 60_000
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"

function createImage() {
  const answer = Array.from({length:5}, () => alphabet[randomInt(alphabet.length)]).join("")
  const svg = captcha(answer, {width:180, height:56, noise:3, fontSize:44, background:"#eef2fb"})
  return { answer, image:"data:image/svg+xml;base64," + Buffer.from(svg).toString("base64") }
}

// A single process owns the counters. The client never receives the expected text.
export function createVerificationHandler(issue = createImage, now = Date.now) {
  const sessions = new Map()
  const attempts = new Map()
  function prune(store, cutoff) {
    for (const [key, value] of store) {
      if (value.expires > cutoff) break
      store.delete(key)
    }
  }
  return async function verify({method, headers, body, ip, secure}) {
    const responseHeaders = {"Cache-Control":"no-store"}
    function send(status, data) {
      return Response.json(data, {status, headers:responseHeaders})
    }
    if (method !== "POST" || headers["content-type"] !== "application/json") return send(403, {})
    if (headers.origin && !["https://" + headers.host, "http://" + headers.host].includes(headers.origin)) return send(403, {})
    const time = now()
    prune(sessions, time)
    prune(attempts, time)
    if (!attempts.has(ip)) attempts.set(ip, { count:0, expires:time + 60_000 })
    if (++attempts.get(ip).count > 30) return send(429, {})
    const parts = []
    let size = 0
    for await (const part of body || []) {
      size += part.byteLength
      if (size > 512) return send(413, {})
      parts.push(part)
    }
    let input
    try { input = JSON.parse(Buffer.concat(parts).toString("utf8")) } catch { return send(400, {}) }
    if (!["copy", "refresh", "answer"].includes(input?.action)) return send(400, {})
    let id = headers.cookie?.match(/(?:^|;\s*)lookup_copy=([a-f0-9]{48})(?:;|$)/)?.[1]
    let session = sessions.get(id)
    if (!session) {
      if (sessions.size >= 5000) return send(429, {})
      id = randomBytes(24).toString("hex")
      session = { expires:time + sessionLife, due:input.action !== "copy" }
      sessions.set(id, session)
      responseHeaders["Set-Cookie"] = "lookup_copy=" + id + "; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=1800" +
        (secure ? "; Secure" : "")
    }
    if (!session.due && input.action === "copy") {
      session.due = true
      return send(200, { allowed:true })
    }
    const current = session.challenge
    if (input.action === "answer" && current && time < current.expires &&
        current.id === input.id && current.answer === String(input.answer).trim().toUpperCase()) {
      delete session.challenge
      session.due = false
      return send(200, { allowed:true })
    }
    session.due = true
    const {answer, image} = issue()
    const nonce = randomBytes(16).toString("hex")
    session.challenge = { answer, id:nonce, expires:time + challengeLife }
    return send(200, { allowed:false, id:nonce, image, retry:input.action === "answer" })
  }
}

export function createVerification(issue, now) {
  const verify = createVerificationHandler(issue, now)
  return async (req, res) => {
    const response = await verify({
      method:req.method, headers:req.headers, body:req, ip:req.socket.remoteAddress,
      secure:req.socket.encrypted || req.headers.origin?.startsWith("https://"),
    })
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  }
}
