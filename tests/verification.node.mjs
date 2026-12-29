import assert from "node:assert/strict"
import { createServer } from "node:http"
import { once } from "node:events"
import { test } from "node:test"
import { createVerification } from "../scripts/verification.mjs"

async function session(t) {
  let now = 0
  let seq = 0
  // Only this test process uses deterministic synthetic challenges.
  const issue = () => ({ answer:"ABCD" + (++seq), image:"fixture" + seq })
  const server = createServer(createVerification(issue, () => now))
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  t.after(() => server.close())
  let cookie
  async function send(action, id, answer) {
    const headers = { "Content-Type":"application/json" }
    if (cookie) headers.cookie = cookie
    const res = await fetch("http://127.0.0.1:" + server.address().port + "/api/batch-copy", {
      method:"POST", headers, body:JSON.stringify({action,id,answer})
    })
    assert.equal(res.status, 200)
    if (res.headers.has("set-cookie")) {
      const value = res.headers.get("set-cookie")
      assert.match(value, /HttpOnly/)
      cookie = value.split(";")[0]
    }
    return res.json()
  }
  return {send, advance:ms => { now += ms }}
}

test("verification is required on the second batch and resets after success", async t => {
  const {send} = await session(t)
  assert.equal((await send("copy")).allowed, true)
  const due = await send("copy")
  assert.equal(due.allowed, false)
  assert.equal(due.answer, undefined)
  const second = await send("copy")
  assert.equal(second.allowed, false)
  const newImage = await send("refresh")
  assert.notEqual(newImage.id, second.id)
  const retry = await send("answer", newImage.id, "WRONG")
  assert.equal(retry.retry, true)
  assert.equal(retry.allowed, false)
  assert.equal((await send("answer", retry.id, "abcd4")).allowed, true)
  assert.equal((await send("copy")).allowed, true)
  assert.equal((await send("copy")).allowed, false)
})

test("stale and expired challenges cannot authorize a batch", async t => {
  const {send,advance} = await session(t)
  await send("copy")
  const old = await send("copy")
  await send("refresh")
  const latest = await send("answer", old.id, "ABCD1")
  assert.equal(latest.allowed, false)
  advance(120001)
  assert.equal((await send("answer",latest.id,"ABCD3")).allowed, false)
  advance(1800000)
  assert.equal((await send("copy")).allowed, true)
})
