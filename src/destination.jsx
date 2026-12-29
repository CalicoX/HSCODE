import { useId, useState } from "react"
import { Icon } from "@/icons"
import { useLookup } from "@/context"
import { Checks } from "@/classification"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Table, TableRow, TableBody, TableCell } from "@/components/ui/table"

function Rate({ row }) {
  if (!row.duty) return row.six ? "Six-digit line" : "Rate not loaded"
  return <>General duty <b>{row.duty}</b>
    {row.col2 && row.col2 !== row.duty && " · Column 2 " + row.col2}
    {row.unit && " · Unit " + (row.unit === "No" ? "No." : row.unit)}
  </>
}

function TariffLines({ code, tariff, digits }) {
  const { hts, system, model } = useLookup()
  const { rows, source, note } = model.localRows(code)
  const visible = tariff ? [tariff] : rows.filter(row => !digits || row.code.startsWith(digits))
  return <Card className="hs-dw-panel" id="destination">
    <CardHeader className="hs-dw-head"><b>U.S. {system} codes</b><span>{source}</span></CardHeader>
    {visible.length > 0 && <Table className="hs-tariff" aria-label={system + " lines"}>
      <TableBody>{visible.map(row => <TableRow key={row.code} className="hs-dw-row">
        <TableCell><code>{row.code}</code></TableCell>
        <TableCell className="hs-dw-desc">{row.desc}</TableCell>
        <TableCell className="hs-dw-rate">{hts ? <Rate row={row} /> : row.unit}</TableCell>
      </TableRow>)}</TableBody>
    </Table>}
    {note && <div className="hs-dw-empty">{note}</div>}
  </Card>
}

export function Direction({ code, tariff, digits }) {
  const { system, changeDirection } = useLookup()
  if (system) return <TariffLines code={code} tariff={tariff} digits={digits} />
  return <div className="hs-dw">
    <p className="hs-dw-title">U.S. classification</p>
    <div className="hs-dw-grid">
      {["import", "export"].map(move =>
        <Button key={move} variant="plain" className="hs-dw-btn" data-move={move}
          onClick={() => changeDirection(move, code)}>
          <b>{move === "import" ? "Import · U.S." : "Export · U.S."}</b>
          <span>{move === "import" ? "HTS" : "Schedule B"} · 10 digits</span>
        </Button>)}
    </div>
  </div>
}

function LocalItem({ row, rowId }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return <div className="hs-local-item">
    <div className="hs-local-main">
      <div className="hs-local-code-row"><span className="hs-local-code">{row.code}</span></div>
      <div className="hs-local-desc-cell">
        <p className="hs-local-desc">{row.desc}</p>
        {(row.detail || !!row.checks?.length) && <Button variant="link" data-local-toggle={rowId} aria-expanded={open}
          aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Hide details" : "View details"}<Icon name="chevron" />
        </Button>}
      </div>
      <div className="hs-local-action">
        {row.duty ? <>
          <Badge variant="duty">{row.duty}</Badge>
          {row.col2 && row.col2 !== row.duty && <span className="hs-duty-alt">Col. 2 {row.col2}</span>}
        </> : <span className="hs-duty-alt">Rate not listed</span>}
      </div>
    </div>
    {open && <div className="hs-local-detail" id={id}>
      {row.detail && <div><h4>What this row covers</h4><p>{row.detail}</p></div>}
      <Checks items={row.checks} />
    </div>}
  </div>
}

export function LocalClassifications({ code }) {
  const { model, market, edit } = useLookup()
  const country = model.COUNTRIES[market || "US"]
  const { rows, real } = model.localRows(code, country.id)
  const note = real ? "Compare the ten-digit options and verify the current rate before filing." : "No ten-digit line in this edition."
  return <Card className="hs-local" id="destination">
    <CardHeader className="hs-local-head">
      <h3>{country.id} import classifications</h3>
      <span className="hs-local-system"><Icon name="info" />{country.system} · {country.digits} digits</span>
    </CardHeader>
    <p className="hs-local-note"><Icon name="info" /><span>{note}</span></p>
    {rows.length > 0 && <div className="hs-local-row-head" aria-hidden="true">
      <span>Code</span><span>Description</span><span>Action</span>
    </div>}
    {rows.map((row, i) => <LocalItem key={row.code} row={row} rowId={[country.id, code, i].join("|")} />)}
    <p className="hs-local-verify"><Icon name="shield" />
      {rows.length ? <>
        <span>Does this description match your item? If not, add more detail and search again.</span>
        <Button variant="link" data-edit="" onClick={edit}>Edit search</Button>
      </> : <span>Review the six-digit classification above.</span>}
    </p>
  </Card>
}
