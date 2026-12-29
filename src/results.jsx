import { BatchActions } from "@/batch-actions"
import { resolveRow, summarizeRows } from "@/lib/queries"
import { useEffect, useState } from "react"
import { Check } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { MatchTable } from "@/match-table"
import { Button } from "@/components/ui/button"
import { Toggle } from "@/components/ui/toggle"
import { TreeField } from "@/chapters"
import { Classification } from "@/classification"
import { Direction, LocalClassifications } from "@/destination"
import { Icon } from "@/icons"
import { scrollToBlock, useLookup } from "@/context"

function Step({ number, title, hint }) {
  return <div className="hs-step-head">
    <span className="hs-step-num" aria-hidden="true">{number}</span>
    <span className="hs-step-title">{title}</span><span className="hs-step-hint">{hint}</span>
  </div>
}

function Refine({ config, count, current, change }) {
  const lead = current === "unsure" ? "Showing all " + count + " candidates. "
    : "Narrowed to " + count + " candidate" + (count === 1 ? "" : "s") + ". "
  return <div className="hs-refine">
    <h3>Help narrow down the results</h3>
    <p className="sub">If none of these fit, <a href="#chapters" data-browse="">browse by chapter below</a> and drill down from the schedule instead.</p>
    <p className="hs-refine-q" id="refine-q">{config.question}</p>
    <div className="hs-chips" role="group" aria-labelledby="refine-q">
      {config.options.map(({ id, label }) => <Toggle key={id} data-refine={id} pressed={current === id}
        onPressedChange={on => change(on ? id : null)}>
        {current === id && <Icon name="check" />}{label}
      </Toggle>)}
    </div>
    {current && <>
      <div className="hs-refine-feedback"><Icon name="info" /><span>{lead + config.feedback[current]}</span></div>
      <div><Button variant="link" data-refine="clear" onClick={() => change(null)}>Clear answer</Button></div>
    </>}
  </div>
}

function Candidates({ row, onRefine, onPick }) {
  const { system, model, movement, market } = useLookup()
  const { result, choices: shown, refine, tariff, entry } = row
  const code = entry?.code
  const country = model.COUNTRIES[market || "US"]
  function goToDestination() {
    scrollToBlock(document.getElementById("destination"))
  }
  return <>
    <Step number="1" title="Six-digit candidates" hint={shown.length + " shown"} />
    {result.family && <Refine config={model.REFINE[result.family]} count={shown.length} current={refine}
      change={onRefine} />}
    {refine && !code && <p className="hs-results-lede" role="status">Confirm a code below to update your results.</p>}
    <div className={"hs-cands" + (shown.length === 1 ? " is-one" : "")}>
      {shown.map(item => <Classification key={item.code} kind={result.kind} entry={item}
        primary={item.code === code && shown.length > 1} onDestination={goToDestination}
        onConfirm={item.code === code ? undefined : onPick} />)}
    </div>
    <p className="hs-note"><Icon name="info" />
      <span>Candidate classifications are starting points. Confirm the material, construction and final use before you use a code.</span>
    </p>
    {code && <Direction code={code} tariff={tariff} />}
    {code && !system && <div className="hs-step-block" id="step-local">
      <Step number="2" title={movement === "import" ? "Full import code" : "Code at the destination"}
        hint={country.name + " · " + country.system} />
      {shown.length > 1 && <div className="hs-pick">
        <span className="hs-field-label" id="pick-label">Which six-digit candidate?</span>
        <div className="hs-pick-grid" role="group" aria-labelledby="pick-label">
          {shown.map(item => <Button variant="plain" key={item.code} data-cand={item.code} aria-pressed={code === item.code}
            className={"hs-pick-card" + (code === item.code ? " is-on" : "")} onClick={() => onPick(item, false)}>
            <span className="hs-pick-code">{item.code}</span><span className="hs-pick-desc">{item.optionLabel || item.short}</span>
            {code === item.code && <span className="hs-pick-check"><Icon name="check" /></span>}
          </Button>)}
        </div>
      </div>}
      <LocalClassifications key={code} code={code} />
    </div>}
  </>
}

function HeadingTree({ tree }) {
  const { search } = useLookup()
  const [open, setOpen] = useState(null)
  return <>
    <p className="hs-results-lede">{tree.level === "chapter"
      ? "Chapter " + tree.chapterNum + " · " + tree.chapterTitle + ". Open a heading to see its six-digit subheadings."
      : "Heading " + tree.digits + ". Pick a six-digit subheading to get the answer, then a destination for the local line."}</p>
    {!tree.heads.length ? <div className="hs-empty">No subheadings were found for {tree.digits}. Check the digits and try again.</div>
      : <div className="cp-tree hs-tree">
        {tree.heads.map(head => <TreeField key={head.code} value={head.code} name={head.title || "Heading"}
          label={"Heading " + head.code} attr="pick" options={head.subs} open={open === head.code}
          onToggle={on => setOpen(on ? head.code : null)} onPick={next => { setOpen(null); search(next) }} />)}
      </div>}
  </>
}

function Suggestions({ chapters }) {
  const { setChapter } = useLookup()
  const single = chapters.length === 1
  return <>
    <p className="hs-results-lede">{single
      ? "The description points at one chapter. Open it to pick a heading, then a six-digit code."
      : "The description can sit across several chapters. Open a chapter to pick a heading, then a six-digit code."}</p>
    <div className={"hs-chap-list" + (single ? " is-one" : "")}>
      {chapters.map(item => <Button key={item.range} variant="plain" className="hs-chap"
        data-open-chapter={item.from + "-" + item.to} onClick={() => setChapter(item)}>
        <span className="hs-chap-mark">{item.range}</span>
        <span className="hs-chap-copy">
          <span className="hs-chap-name">{item.label}</span>
          <span className="hs-chap-meta">{item.count ? item.count + " six-digit line" + (item.count === 1 ? "" : "s") : "No six-digit lines yet"}</span>
        </span>
      </Button>)}
    </div>
  </>
}

function NoMatch({ result }) {
  const { edit } = useLookup()
  const tips = ["Try a more specific product name.", "Add the material or intended use.", "Check the digits, or change the destination at the top of the page."]
  return <div className="hs-empty">
    <p>{result.reason === "code" ? "This edition has no entry for “" + result.digits + "”." : "No result for “" + result.query + "”."}</p>
    <ul className="hs-empty-tips">{tips.map(tip => <li key={tip}><Icon name="arrow" /><span>{tip}</span></li>)}</ul>
    <div className="hs-results-actions" style={{ justifyContent: "center" }}>
      <Button variant="outline" size="sm" data-edit="" onClick={edit}>Edit search</Button>
      <Button variant="ghost" size="sm" data-browse="" onClick={() => scrollToBlock(document.getElementById("chapters"))}>Browse chapters</Button>
    </div>
  </div>
}

function SingleDetails({ row, onPick, onRefine }) {
  const { result, entry, tariff } = row
  const { kind, code } = result
  if (kind === "product" || kind === "prefix") {
    return <Candidates row={row} onRefine={onRefine} onPick={onPick} />
  }
  if (kind === "code" || kind === "localcode") {
    return <>
      <div className="hs-cands is-single">
        <Classification entry={entry} primary={kind === "code"} kind={kind} />
      </div>
      <Direction code={code} showLines tariff={tariff} digits={result.digits} />
    </>
  }
  if (kind === "tree") return <HeadingTree tree={result.tree} />
  if (kind === "chapters") return <Suggestions chapters={result.chapters} />
  return <NoMatch result={result} />
}

export function Results({ result }) {
  const { model, edit, system, hts, setStatus } = useLookup()
  const [rows, setRows] = useState(result.rows)
  const { hs, local } = summarizeRows(rows)
  useEffect(() => {
    setStatus(`Search finished. HS ${hs}.` + (local ? ` ${system} ${local}.` : ""))
  }, [hs, local, system, setStatus])
  const single = rows.length === 1 ? rows[0] : null
  function update(index, changes, selected) {
    setRows(current => current.map((row, i) => i === index
      ? resolveRow(model, { ...row, ...changes }, system, selected)
      : row))
  }
  function chooseHS(index, entry) {
    const row = rows[index]
    if (row.entry?.code === entry.code) return
    // Keep the original candidates available for a new answer or selection.
    update(index, { entry, result: row.result.kind === "tree" ? model.compute(entry.code) : row.result })
  }
  function refineSingle(refine) {
    const choices = model.visibleCandidates(single.result, refine)
    const entry = choices.find(item => item.code === single.entry?.code) || null
    update(0, { refine, choices, entry }, entry ? single.tariff?.code : undefined)
  }
  const reference = system === "Schedule B"
    ? "https://www.census.gov/foreign-trade/schedules/b/2026/index.html"
    : "https://hts.usitc.gov/"
  return <section className="hs-results" id="results" aria-labelledby="results-title">
    <div className="shell">
      <div className="zip-section-head">
        <div className="hs-results-title">
          <h2 id="results-title">Lookup results</h2>
          <Badge variant="count" id="results-count">{rows.length}</Badge>
        </div>
        <Button variant="outline" size="sm" id="edit-search" onClick={edit}>Edit<span className="hide-sm"> search</span></Button>
      </div>
      <div className="results-completion">
        <span>{result.source}</span>
        <progress className="lookup-progress" aria-label="Items checked" value={rows.length} max={rows.length}/>
        <span><Check size={15} aria-hidden="true"/>Done</span>
      </div>
      <div className="results-summary">
        <div className="hs-results-lede" id="results-meta">
          <span>{system && <strong>HS</strong>}{hs}</span>
          {local && <span><strong>{system}</strong>{local}</span>}
        </div>
        <BatchActions rows={rows}/>
      </div>
      <div id="results-body">
        <MatchTable rows={rows}
          onPick={chooseHS}
          onLine={(index, line) => update(index, {}, line.code)} />
        <p className="source-note">
          <a href={reference} target="_blank" rel="noreferrer">{model.source}</a>
          {hts ? " · General rates only. Verify the current tariff and any additional duties." : " · Verify the classification before filing."}
        </p>
        {single && <details className="hs-single-details">
          <summary>Classification details<Icon name="chevron" /></summary>
          <SingleDetails row={single} onRefine={refineSingle}
            onPick={(entry, returnToTable = true) => {
              chooseHS(0, entry)
              if (returnToTable) requestAnimationFrame(() => scrollToBlock(document.getElementById("results")))
            }} />
        </details>}
      </div>
    </div>
  </section>
}
