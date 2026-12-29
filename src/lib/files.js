import Papa from "papaparse"
import { readSheet } from "read-excel-file/browser"
import { labels, localLabels, QUERY_LIMIT, queryLines } from "@/lib/queries"

const normalizeCell = cell => String(cell ?? "").replace(/[\r\n]+/g, " ").trim()

export async function readList(file) {
  if (!file || file.size > 1024 * 1024) throw Error("Choose one file up to 1 MB.")
  const extension = file.name.split(".").pop().toLowerCase()
  let lines
  if (extension === "txt") {
    lines = queryLines(await file.text())
  } else if (extension === "xlsx" || extension === "csv") {
    let rows
    if (extension === "xlsx") {
      try { rows = await readSheet(file, 1) }
      catch { throw Error("Cannot read this workbook. Save the first sheet as CSV and try again.") }
    } else {
      const parsed = Papa.parse(await file.text(), { skipEmptyLines: "greedy", delimitersToGuess: [",", ";", "\t"] })
      if (parsed.errors.some(error => error.type === "Quotes")) throw Error("Check the quotation marks in this CSV file.")
      rows = parsed.data
    }
    const header = rows[0]?.findIndex(cell => /^(your product|products?|product (name|description)|description|query|(?:hs|hts|schedule b) ?code|code)$/i.test(normalizeCell(cell))) ?? -1
    if (header < 0 && rows.some(row => row.slice(1).some(normalizeCell)))
      throw Error("Use one column, or label the column Product, Description or Code.")
    lines = rows.slice(header >= 0 ? 1 : 0).map(row => normalizeCell(row[Math.max(header, 0)])).filter(Boolean)
  } else throw Error("Choose a CSV, XLSX or TXT file.")
  if (!lines.length) throw Error("No products or codes found in this file.")
  if (lines.length > QUERY_LIMIT) throw Error(`This file has ${lines.length} items. Split it into files of up to ${QUERY_LIMIT} items.`)
  return lines.join("\n")
}

export function saveCsv(name, data) {
  const csv = Papa.unparse(data, { quotes: true, escapeFormulae: /^[\s\u0000-\u001f]*[=+@-]/ })
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = name + ".csv"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportRows(rows, system) {
  const national = system ? [system + " code"] : []
  const rate = system === "HTS"
  saveCsv((system || "HS").toLowerCase().replace(" ", "-") + "-results", [
    ["#", "Your product", "HS code", ...national, "Description", ...(rate ? ["General duty"] : []),
      ...(system ? ["HS status", system + " status"] : ["Status"])],
    ...rows.map(({query, entry, tariff, status, localStatus}, i) => [
      i + 1, query, entry?.code || "", ...(system ? [tariff?.code || ""] : []),
      [entry?.optionLabel || entry?.short, tariff?.desc].filter(Boolean).join(" · "), ...(rate ? [tariff?.duty || ""] : []),
      labels[status], ...(system ? [localLabels[localStatus] || ""] : [])
    ]),
  ])
}
