export const QUERY_LIMIT = 50

export function queryLines(raw) {
  return raw.split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean)
}

// Status describes the six-digit HS match. Only a resolved target code
// may be copied, even when the HS match is already complete.
export function resolveRow(model, row, system, selected) {
  const { entry, result, choices } = row
  const lines = system && entry ? model.localRows(entry.code).rows.filter(line =>
    result.kind !== "localcode" || line.code.startsWith(result.digits)) : []
  const tariff = lines.length === 1 ? lines[0] : lines.find(line => line.code === selected)
  const code = system ? tariff?.code : entry?.code
  const status = entry ? "MATCHED" : choices.length ? "INCOMPLETE" : "UNMATCHED"
  const localStatus = system && entry
    ? tariff ? "READY" : lines.length ? "PENDING" : "UNAVAILABLE"
    : null
  return { ...row, lines, tariff, code, status, localStatus }
}

export function matchLine(model, query, system) {
  const result = model.compute(query)
  const choices = result.tree
    ? result.tree.heads.flatMap(head => head.subs.map(sub => model.HS[sub.code])).filter(Boolean)
    : result.candidates || []
  const entry = result.entry || null
  return resolveRow(model, { query, result, choices, entry }, system)
}

export const labels = { MATCHED: "Matched", UNMATCHED: "Unmatched", INCOMPLETE: "Incomplete" }
export const localLabels = { READY: "Ready", PENDING: "Selection required", UNAVAILABLE: "Not listed" }

export function summarizeRows(rows) {
  const count = status => rows.filter(row => row.status === status || row.localStatus === status).length
  const format = parts => parts.filter(([n]) => n).map(([n, text]) => n + " " + text).join(" · ")
  const matched = count("MATCHED")
  const review = format([[count("INCOMPLETE"), "to review"], [count("UNMATCHED"), "unmatched"]])
  return {
    hs: [`${matched} of ${rows.length} matched`, review].filter(Boolean).join(" · "),
    local: format([[count("READY"), "ready"], [count("PENDING"), "to select"], [count("UNAVAILABLE"), "not listed"]]),
  }
}
