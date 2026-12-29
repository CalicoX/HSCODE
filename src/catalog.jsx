import * as data from "../assets/hs-data"
import { useEffect, useState } from "react"
import { createLookup } from "../assets/app"
import { Lookup } from "@/lookup"

// Keep the editor mounted while the larger reference files load or retry.
function loadTable(name, key) {
  if (window[key]) return Promise.resolve(window[key])
  return new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = "assets/data/" + name + ".js"
    script.onload = () => window[key] ? resolve(window[key]) : reject(Error("Missing " + key))
    script.onerror = reject
    document.head.append(script)
  })
}

export function Catalog({ page }) {
  const [model, setModel] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const exporting = page === "schedule-b"
  useEffect(() => {
    let active = true
    Promise.all([loadTable("hs", "HS_CATALOG"), loadTable(exporting ? "schedule-b" : "hts", "US_LINES")])
      .then(([catalog, lines]) => {
        if (active) setModel(createLookup(data, catalog, lines, exporting))
      })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [attempt, exporting])
  return <Lookup model={model} hts={page === "hts"} exporting={exporting} failed={failed}
    retry={() => { setFailed(false); setAttempt(value => value + 1) }} />
}
