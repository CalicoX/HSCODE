import { useEffect, useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Icon } from "@/icons"
import { useLookup } from "@/context"
import { copyText } from "@/lib/clipboard"

export function Checks({ items, title = "Check before you choose" }) {
  if (!items?.length) return null
  return <div className="hs-verify">
    <p className="hs-verify-h">{title}</p>
    <ul>{items.map(item => <li key={item}><Icon name="checkSq" /><span>{item}</span></li>)}</ul>
  </div>
}

function CopyButton({ code }) {
  const { setToast } = useLookup()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])
  async function copy() {
    const ok = await copyText(code)
    setCopied(ok)
    setToast({ error: !ok, text: ok ? code + " copied to clipboard" : "Copy failed. Select the code and copy it manually." })
  }
  return <Button variant="outline" size="sm" data-copy={code} onClick={copy}>
    <Icon name={copied ? "check" : "copy"} /><span>{copied ? "Copied" : "Copy code"}</span>
  </Button>
}

export function Classification({ entry, primary, kind, onDestination, onConfirm }) {
  const { system, model } = useLookup()
  const [open, setOpen] = useState(false)
  const detailId = useId()
  const local = kind === "localcode"
  const candidate = !local && kind !== "code"
  const tag = local ? "Local code lookup" : !candidate ? "Six-digit code" : primary ? "Selected" : null
  const path = [
    ["Chapter", entry.chapter.num, entry.chapter.title],
    ["Heading", entry.heading.num, entry.heading.title],
    ["Subheading", entry.code, entry.sub.title],
  ]
  const details = [
    ["How the code is built", entry.detail?.build],
    ["Common mix-up", entry.detail?.mixup],
    ["Detail usually needed", entry.detail?.note],
  ].filter(([, text]) => text)
  return <Card asChild className={"hs-cand" + (primary ? " is-primary" : "")}>
    <article>
      <CardHeader className="hs-cand-top">
        <div><span className="hs-code">{entry.code}</span>
          <span className="hs-code-meta">{candidate && "6-digit "}HS · Chapter {entry.chapter.num}</span></div>
        {tag && <Badge>{tag}</Badge>}
      </CardHeader>
      <h3>{entry.optionLabel || entry.short}</h3>
      {kind !== "code" && entry.plain && <p>{entry.plain}</p>}
      <div className="hs-path">
        {path.map(([label, code, title]) => <div key={label} className="hs-path-row">
          <span className="hs-path-k">{label}</span>
          <span className="hs-path-v"><b>{code}</b>{title}</span>
        </div>)}
      </div>
      {candidate && <>
        <Checks items={entry.verify} />
        <p className="hs-lookup-meta"><span><b>Data source</b>{model.source}</span></p>
      </>}
      {!local && <CardFooter className="hs-cand-actions">
        {onConfirm ? <Button variant="outline" size="sm" aria-label={"Use HS code " + entry.code}
          onClick={() => onConfirm(entry)}>Use this code</Button> : !system && <CopyButton code={entry.code} />}
        {details.length > 0 && <Button variant="link" data-toggle={entry.code} aria-expanded={open}
          aria-controls={detailId} onClick={() => setOpen(!open)}>
          {open ? "Hide" : "View"} classification details<Icon name="chevron" />
        </Button>}
        {candidate && !onConfirm && <Button variant="link" data-dest={entry.code} onClick={() => onDestination(entry.code)}>
          {system ? "See " + system + " lines " : "See destination lines "}<Icon name="arrow" />
        </Button>}
      </CardFooter>}
      {!local && details.length > 0 && <div className="hs-detail" id={detailId} hidden={!open}>
        {candidate ? <>
          {details.map(([title, text]) => <div key={title}><h4>{title}</h4><p>{text}</p></div>)}
          <p className="hs-fine">Check the full classification notes before filing.</p>
        </> : <>
          {entry.plain && <p>{entry.plain}</p>}
          <Checks items={entry.verify} />
        </>}
      </div>}
    </article>
  </Card>
}
