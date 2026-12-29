import { createVerificationHandler } from "../scripts/verification.mjs"

const verify = createVerificationHandler()

export default {
  fetch(request) {
    const url = new URL(request.url)
    const headers = Object.fromEntries(request.headers)
    headers.host ||= url.host
    return verify({
      method: request.method, headers, body: request.body,
      ip: headers["x-vercel-forwarded-for"] || "unknown",
      secure: url.protocol === "https:",
    })
  },
}
