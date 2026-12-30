import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { UploadMenu } from "@/upload"
import { readList } from "@/lib/files"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { QueryEditor } from "@/query-editor"
import { Icon } from "@/icons"
import { Results } from "@/results"
import { matchLine, queryLines, QUERY_LIMIT } from "@/lib/queries"
import { Chapters } from "@/chapters"

import { Context, useLookup, scrollToBlock } from "@/context"
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Check, ChevronUp, Eraser, Globe } from "lucide-react"

const byId = id => document.getElementById(id)

function ClassificationMenu() {
  const { movement, changeDirection } = useLookup()
  const [open, setOpen] = useState(false)
  const options = [
    { value: null, label: "International HS", description: "HS code · 6 digits", icon: Globe },
    { value: "import", label: "Import · U.S.", description: "HTS code · 10 digits", icon: ArrowDownToLine },
    { value: "export", label: "Export · U.S.", description: "Schedule B · 10 digits", icon: ArrowUpFromLine },
  ]
  // Keep the upward menu clear of the sticky header on a scrolled page.
  const trigger = useRef(null)
  const pointerActivation = useRef(false)
  function changeOpen(next) {
    setOpen(next)
    if (!next) return
    const top = trigger.current.getBoundingClientRect().top
    const needed = Math.min(movement ? 248 : 196, window.innerHeight - 56)
    if (top < needed) window.scrollBy({ top: top - needed, behavior: "instant" })
  }
  // Opening on pointerdown can scroll a menu item under the pointer before
  // release. Wait for the completed click and leave keyboard handling to Radix.
  return <DropdownMenu modal={false} open={open} onOpenChange={changeOpen}>
    <DropdownMenuTrigger asChild
      onPointerDown={event => {
        pointerActivation.current = event.button === 0 && !event.ctrlKey
        if (pointerActivation.current) event.preventDefault()
      }}
      onClick={event => {
        // Radix opens the menu for keyboard activation. Only mirror completed
        // pointer clicks here so Enter and Space are not toggled closed again.
        const fromPointer = pointerActivation.current || event.detail > 0
        pointerActivation.current = false
        if (!fromPointer || event.ctrlKey) return
        changeOpen(!open)
      }}>
      <Button ref={trigger} variant="ghost" className="classification-trigger"
        aria-label={movement ? undefined : "U.S. classification"}>
        <ArrowLeftRight aria-hidden="true" />
        {movement ? options.find(option => option.value === movement).label : <span>U.S.<span className="direction-suffix"> classification</span></span>}
        <ChevronUp aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent className="hs-editor-menu" side="top" align="start" avoidCollisions={false}>
      {options.filter(option => movement || option.value).map(({ value, label, description, icon: Glyph }) =>
        <DropdownMenuItem key={label} onSelect={() => changeDirection(value)}>
          <Glyph size={16} aria-hidden="true" />
          <span>{label}<small>{description}</small></span>
          {value === movement && <Check size={16} aria-hidden="true" />}
        </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
}

function SearchForm({ input, draft, onDraft, error, busy, failed, retry }) {
  const { model, hts, system, search, progress, setError, setStatus } = useLookup()
  const file = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const sample = hts ? ["0101210010", "Cotton T-shirt", "847130"] : ["010121", "847130", "Coffee"]
  const examples = system === "Schedule B" ? ["Laptop", "010121", "Coffee"] : hts ? ["live horses", "010121", "0101"] : ["Cotton T-shirt", "Ceramic mug", "610910"]
  const count = queryLines(draft).length
  const overLimit = count > QUERY_LIMIT
  const message = overLimit
    ? `You entered ${count} items. Split your list into batches of up to ${QUERY_LIMIT}.`
    : error
  const action = !model && !failed ? "Loading…" : busy ? "Searching…" : count > 1 ? "Find codes" : "Find code"
  const hint = `Enter 1–${QUERY_LIMIT} products or codes, one per line.`
  function appendList(list, uploaded = false) {
    const value = input.current.value
    if (queryLines(value).length + queryLines(list).length > QUERY_LIMIT) {
      setError("This would exceed 50 items. Clear the editor or use a smaller list.")
      return
    }
    const next = value.trim() ? value.trimEnd() + "\n" + list : list
    onDraft(next, value.trim() ? "Mixed list" : uploaded ? "Uploaded file" : "Sample list")
    requestAnimationFrame(() => {
      input.current.focus()
      input.current.scrollTop = input.current.scrollHeight
    })
  }
  async function loadFile(files) {
    if (files.length === 0 || reading || busy) return
    if (files.length > 1) return setError("Choose one file at a time.")
    setReading(true)
    try { appendList(await readList(files[0]), true) }
    catch (error) { setError(error.message) }
    finally { setReading(false) }
  }

  function chooseExample(example) {
    // Preserve a pasted list when adding an example to it.
    onDraft(draft.includes("\n") && count ? draft.trimEnd() + "\n" + example : example)
    input.current.focus()
  }

  function clearInput() {
    onDraft("")
    setStatus("Input cleared.")
    input.current.focus()
  }

  return (
    <form className="hs-tool" id="search-form" noValidate onSubmit={event => {
      event.preventDefault()
      if (model && !reading && !busy && !overLimit) search(draft)
    }}>
      <Label htmlFor="query" className="sr-only">{hint}</Label>
      <input hidden type="file" ref={file} accept=".csv,.txt,.xlsx" aria-label="Upload product list"
        onChange={event => { loadFile(event.target.files); event.target.value = "" }} />
      <div className="hs-input-wrap" data-dragging={dragging}
        onDragOver={event => {
          if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setDragging(true) }
        }}
        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
        onDrop={event => {
          if (!event.dataTransfer.files.length) return
          event.preventDefault()
          setDragging(false)
          loadFile(event.dataTransfer.files)
        }}>
        <div className="hs-examples">
          <span id="examples-label">Try an example:</span>
          <div className="hs-example-buttons" role="group" aria-labelledby="examples-label">
            {examples.map(example => <Button key={example} variant="plain" data-example={example}
              disabled={count >= QUERY_LIMIT} onClick={() => chooseExample(example)}>{example}</Button>)}
          </div>
          <div className="hs-query-actions">
            {draft && <Button variant="ghost" size="sm" className="hs-clear-all"
              aria-controls="query" disabled={reading} onClick={clearInput}>
              <Eraser aria-hidden="true" />Clear all
            </Button>}
            <span id="query-count" className="hs-query-count">{count} / {QUERY_LIMIT}</span>
          </div>
        </div>
        <QueryEditor input={input} draft={draft} onDraft={onDraft} hint={hint} invalid={!!message} />
        <div className="hs-action">
          <ClassificationMenu />
          <UploadMenu file={file} busy={reading || busy} sample={sample}
            addSample={() => appendList(sample.join("\n"))}/>
          <Button type="submit" id="submit-btn" disabled={!model || reading || busy || overLimit}
            aria-label={action} title={action}>
            {busy ? <span className="hs-spinner" aria-hidden="true" /> : <Icon name="search" />}
            <span>{action}</span>
          </Button>
        </div>
      </div>
      {failed && <p className="hs-error" role="alert">Couldn’t load the code list.
        <Button variant="link" onClick={retry}>Retry</Button>
      </p>}
      {progress && <progress className="lookup-progress" aria-label="Items checked" value={progress.done} max={progress.total} />}
      <p className="hs-error" id="query-error" role="alert" hidden={!message}>
        <Icon name="alert" /><span id="query-error-text">{message}</span>
      </p>
    </form>
  )
}

export function Lookup({ model, hts, exporting, failed, retry }) {
  const input = useRef(null)
  const [draft, setDraft] = useState("")
  const draftSource = useRef("Manual entry")
  const timer = useRef()
  const movement = hts ? "import" : exporting ? "export" : null
  const system = hts ? "HTS" : exporting ? "Schedule B" : null
  const [progress, setProgress] = useState(null)
  const market = movement ? "US" : null
  useEffect(() => {
    try {
      const draft = sessionStorage.getItem("lookup-draft")
      sessionStorage.removeItem("lookup-draft")
      if (draft) setDraft(draft)
    } catch {}
  }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState(null)
  const [chapter, setChapter] = useState(null)
  const [toast, setToast] = useState(null)
  const [status, setStatus] = useState("")
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), 2800)
    return () => clearTimeout(timeout)
  }, [toast])
  useEffect(() => { if (result) scrollToBlock(byId("results")) }, [result])

  function updateDraft(value, source = "Manual entry") {
    clearTimeout(timer.current)
    setBusy(false)
    setProgress(null)
    setResult(null)
    setToast(null)
    setStatus("")
    setError("")
    draftSource.current = source
    setDraft(value)
  }
  function search(raw, source = raw === draft ? draftSource.current : "Manual entry") {
    const lines = queryLines(raw)
    updateDraft(raw, source)
    if (!lines.length || lines.length > QUERY_LIMIT) {
      if (!lines.length) setError("Enter a product description or HS code.")
      input.current.focus()
      return
    }
    setBusy(true)
    setStatus("Searching…")
    const rows = []
    const cache = new Map()
    function runChunk() {
      const end = Math.min(lines.length, rows.length + 4)
      for (const line of lines.slice(rows.length, end)) {
        if (!cache.has(line)) cache.set(line, matchLine(model, line, system))
        rows.push(cache.get(line))
      }
      if (rows.length < lines.length) {
        setProgress({ done: rows.length, total: lines.length })
        timer.current = setTimeout(runChunk, 16)
        return
      }
      setProgress(null)
      setResult({ rows, source, key: timer.current })
      setBusy(false)
    }
    timer.current = setTimeout(runChunk, 0)
  }
  function edit() {
    input.current.focus({ preventScroll: true })
    input.current.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
  }
  function changeDirection(value, query = input.current.value) {
    if (value === movement) return
    try { sessionStorage.setItem("lookup-draft", query) } catch {}
    location.assign(value === "import" ? "hts.html" : value === "export" ? "schedule-b.html" : "index.html")
  }
  const actions = { model, hts, system, market, movement, changeDirection, search, edit, setChapter, setStatus, setToast, progress, setError }
  return (
    <Context.Provider value={actions}>
      <SearchForm input={input} draft={draft} onDraft={updateDraft} error={error} busy={busy} failed={failed} retry={retry} />
      {result && createPortal(<Results key={result.key} result={result} />, byId("results-root"))}
      {createPortal(<Chapters chapter={chapter} />, byId("chapter-grid"))}
      {createPortal(<>
        <div className={"toast" + (toast ? " is-visible" : "")} id="toast" role="status" aria-live="polite">
          {toast && <><Icon name={toast.error ? "alert" : "check"} /><span>{toast.text}</span></>}
        </div>
        <div className="sr-only" id="live-status" role="status" aria-live="polite">{status}</div>
      </>, byId("status-root"))}
    </Context.Provider>
  )
}
