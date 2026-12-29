import { CHAPTERS } from "../assets/hs-data"
import { createPortal } from "react-dom"
import { ChevronDown, ChevronUp } from "lucide-react"
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardFooter, CardHeader } from "@/components/ui/card"
import { Icon } from "@/icons"
import { Checks } from "@/classification"
import { useLookup, scrollToBlock } from "@/context"

export function TreeField({ label, value, name, placeholder, options, open, onToggle, onPick, attr, level }) {
  const id = useId()
  const field = useRef(null)
  const trigger = useRef(null)
  useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!field.current.contains(event.target)) onToggle(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open, onToggle])

  function navigate(event) {
    if (event.key === "Escape" && open) {
      event.stopPropagation()
      trigger.current.focus({ preventScroll: true })
      onToggle(false)
    }
    if (!["ArrowUp", "ArrowDown"].includes(event.key)) return
    event.preventDefault()
    if (!open) onToggle(true)
    const up = event.key === "ArrowUp"
    requestAnimationFrame(() => {
      const list = [...(field.current?.querySelectorAll(".tree-opt") || [])]
      const current = list.indexOf(document.activeElement)
      const next = current < 0 ? (up ? list.length - 1 : 0) : (current + (up ? -1 : 1) + list.length) % list.length
      list[next]?.focus()
    })
  }
  return <div className="tree-row">
    <span className="tree-k" id={id + "-label"}>{label}</span>
    <div className="tree-field" ref={field} onKeyDown={navigate} onBlur={event => {
      if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onToggle(false)
    }}>
      <Button ref={trigger} variant="plain" className={"tree-select" + (!value ? " is-empty" : "")}
        id={id + "-button"} aria-labelledby={id + "-label " + id + "-button"}
        data-level={level} data-tree-open={level ? undefined : value} aria-expanded={open}
        aria-controls={open ? id : undefined} onClick={() => onToggle(!open)}>
        {value && <code>{value}</code>}<span className="tree-name">{name || placeholder}</span><Icon name="chevron" />
      </Button>
      {open && <div id={id} className="tree-menu">
        {options.length ? options.map(option =>
          <Button variant="plain" className="tree-opt" key={option.code} {...{["data-" + attr]: option.code}}
            onClick={() => onPick(option.code)}>
            <code>{option.code}</code><span>{option.name || option.title}</span>
          </Button>) : <p className="cp-empty">No six-digit rows for {value}.</p>}
      </div>}
    </div>
  </div>
}

function ChapterAnswer({ entry }) {
  const { model, system, search } = useLookup()
  const { rows } = model.localRows(entry.code)
  const first = rows[0]

  return <Card className="cp-answer">
    <CardHeader className="cp-answer-head">
      <code>{entry.code}</code>
      <Badge>{system || "International HS"}</Badge>
    </CardHeader>
    <h4>{entry.short}</h4>
    {entry.plain && <p>{entry.plain}</p>}
    {system && <div className="cp-local">
      {rows.length === 1 ? <><code>{first.code}</code><p>{first.desc}</p></>
        : <p>{rows.length ? rows.length + " possible " + system + " codes. Open the lookup to choose a line." : "No line available in this edition."}</p>}
    </div>}
    <Checks items={entry.verify} title="Check before you ship" />
    <CardFooter className="hs-cand-actions">
      <Button size="sm" data-open-code={entry.code} onClick={() => search(entry.code)}>Open full lookup</Button>
      <Button size="sm" variant="ghost" type="reset" data-chapter-reset="">Start over</Button>
    </CardFooter>
  </Card>
}

function ChapterPanel({ chapter }) {
  const { model, setChapter, setStatus, edit } = useLookup()
  const nums = model.chapterNums(chapter)
  const first = nums.length === 1 ? nums[0] : null
  const [num, setNum] = useState(first)
  const [heading, setHeading] = useState(null)
  const [code, setCode] = useState(null)
  const [open, setOpen] = useState(first ? "heading" : "chapter")
  const panel = useRef(null)
  function reset(event) {
    event.preventDefault()
    setNum(first)
    setHeading(null)
    setCode(null)
    setOpen(first ? "heading" : "chapter")
  }
  useEffect(() => {
    function escape(event) {
      if (event.key !== "Escape") return
      if (open) setOpen(null)
      else setChapter(null)
    }
    document.addEventListener("keydown", escape)
    return () => document.removeEventListener("keydown", escape)
  }, [open, setChapter])
  useLayoutEffect(() => {
    const rect = panel.current.getBoundingClientRect()
    if (rect.top > window.innerHeight - 180 || rect.top < 64) scrollToBlock(panel.current)
  }, [chapter])
  const fields = [
    { level: "chapter", label: "Chapter", attr: "chapter-num", value: num, placeholder: "Select a chapter",
      options: nums.map(n => ({ code: n, name: model.chapterTitle(n) })),
      pick: next => {
        setNum(next); setHeading(null); setCode(null); setOpen("heading")
        setStatus("Chapter " + next + " selected. Pick a four-digit heading.")
      } },
    num && { level: "heading", label: "Heading", attr: "heading-num", value: heading, placeholder: "Select a four-digit heading",
      options: model.headingsOf(num),
      pick: next => {
        setHeading(next); setCode(null); setOpen("code")
        setStatus("Heading " + next + " selected. Pick a six-digit code.")
      } },
    heading && { level: "code", label: "Subheading", attr: "tree-code", value: code, placeholder: "Select a six-digit code",
      options: model.codesOf(heading),
      pick: next => { setCode(next); setOpen(null); setStatus("Selected " + next) } },
  ].filter(Boolean)
  return <Card asChild className="chapter-panel">
    <form id="chapter-panel" ref={panel} aria-labelledby="cp-title" onReset={reset} onSubmit={event => event.preventDefault()}>
      <CardHeader className="cp-head">
        <div>
          <h3 id="cp-title">{chapter.from === chapter.to ? "Chapter " : "Chapters "}{chapter.range} · {chapter.label}</h3>
          <p>Drill down: chapter, heading, then six-digit subheading.</p>
        </div>
        <Button variant="outline" size="sm" data-chapter-close="" onClick={() => setChapter(null)}>Close</Button>
      </CardHeader>
      <div id="cp-body">
        {!nums.length ? <p className="cp-empty">This edition has no six-digit lines for this range.
          <Button variant="link" data-edit="" onClick={edit}>Search by description</Button>
        </p> : <>
          {chapter.to - chapter.from + 1 > nums.length && <p className="hs-note"><Icon name="info" />
            <span>Showing lines for {nums.length === 1 ? "chapter " : "chapters "}{nums.join(", ")} in this range. Chapters without lines are left out.</span>
          </p>}
          <div className="cp-tree">
            {fields.map(field => <TreeField key={field.level} {...field} open={open === field.level}
              name={field.options.find(option => option.code === field.value)?.name}
              onToggle={on => setOpen(on ? field.level : null)} onPick={field.pick} />)}
          </div>
          {code && <ChapterAnswer entry={model.HS[code]} />}
        </>}
      </div>
    </form>
  </Card>
}

export function Chapters({ chapter }) {
  const { model, setChapter, setStatus } = useLookup()
  const [columns, setColumns] = useState(1)
  const [expanded, setExpanded] = useState(false)
  useLayoutEffect(() => {
    const grid = document.getElementById("chapter-grid")
    const measure = () => setColumns(getComputedStyle(grid).gridTemplateColumns.split(" ").length)
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(grid)
    return () => observer.disconnect()
  }, [])
  const selected = CHAPTERS.findIndex(item => item.range === chapter?.range)
  const limit = columns * 3
  const showAll = expanded || selected >= limit
  const visible = showAll ? CHAPTERS : CHAPTERS.slice(0, limit)
  const rowEnd = Math.min(visible.length, Math.ceil((selected + 1) / columns) * columns)
  const cards = visible.map((item, i) => {
    const count = model?.chapterNums(item).length
    const lines = model?.chapterEntries(item).length
    const active = selected === i
    return <Button key={item.range} variant="plain" disabled={!model} className="chapter-card" data-chapter={item.from + "-" + item.to}
        aria-expanded={active} aria-controls={active ? "chapter-panel" : undefined} onClick={() => {
          setChapter(active ? null : item)
          setStatus(active ? "Chapter closed." : "Chapters " + item.range + " opened.")
        }}>
        <span className="chapter-mark" aria-hidden="true">{item.range}</span>
        <span className="chapter-copy">
          <span className="chapter-name">{item.label}</span>
          <span className="chapter-meta">{!model ? "–" : count
            ? count + (count === 1 ? " chapter" : " chapters") + " · " + lines + " six-digit line" + (lines === 1 ? "" : "s")
            : "No six-digit lines yet"}</span>
        </span>
      </Button>
  })
  if (chapter && selected >= 0) cards.splice(rowEnd, 0, <ChapterPanel chapter={chapter} key={"panel-" + chapter.range} />)
  return <>
    {cards}
    {createPortal(
      <Button size="sm" variant="outline" aria-controls="chapter-grid" aria-expanded={showAll} onClick={() => {
        if (showAll && selected >= limit) setChapter(null)
        if (showAll) scrollToBlock(document.getElementById("chapters"))
        setExpanded(!showAll)
      }}>
        {showAll ? "Show fewer chapters" : "View all " + CHAPTERS.length + " chapter groups"}
        {showAll ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
      </Button>,
      document.getElementById("chapter-controls")
    )}
  </>
}
