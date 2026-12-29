import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { gzipSync } from "node:zlib"
import { createVerification } from "./scripts/verification.mjs"

const dev = process.argv.includes("--dev")
if (dev) {
  const { context } = await import("esbuild")
  const build = await context({
    entryPoints:["src/main.jsx"], bundle:true, tsconfig:"jsconfig.json", target:"es2020",
    outfile:"assets/ui.js", logLevel:"info",
  })
  await build.rebuild()
  await build.watch()
}
const types = {
  html:"text/html", css:"text/css", js:"text/javascript", svg:"image/svg+xml",
  webp:"image/webp", png:"image/png", jpg:"image/jpeg", woff2:"font/woff2", ico:"image/x-icon",
}
const verify = createVerification()
const cache = new Map()
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost")
    if (url.pathname === "/api/batch-copy") return await verify(req, res)
    const path = url.pathname === "/" ? "/index.html" : url.pathname
    const type = types[path.split(".").pop()]
    if (!["GET","HEAD"].includes(req.method) || !type ||
        !/^\/(?:(?:index|hts|schedule-b|tools)\.html|assets\/[\w./-]+)$/.test(path)) {
      res.writeHead(404).end()
      return
    }
    const zip = /^(?:text|image\/svg)/.test(type) && /\bgzip\b/.test(req.headers["accept-encoding"] || "")
    const key = path + ":" + zip
    let body = cache.get(key)
    if (!body) {
      body = await readFile(new URL("." + path, import.meta.url))
      if (zip) body = gzipSync(body)
      if (!dev || path.startsWith("/assets/data/")) cache.set(key, body)
    }
    res.writeHead(200, {
      "Content-Type":type + (type.startsWith("text") ? "; charset=utf-8" : ""),
      "Cache-Control":"no-cache", Vary:"Accept-Encoding", "X-Content-Type-Options":"nosniff",
      ...(zip ? {"Content-Encoding":"gzip"} : {})
    })
    res.end(body)
  } catch {
    res.writeHead(400).end()
  }
})
server.listen(Number(process.env.PORT || 4180), "127.0.0.1", () => {
  console.log("Lookup ready at http://127.0.0.1:" + server.address().port)
})
