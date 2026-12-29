import { labels, localLabels } from "@/lib/queries"
import { Check, ChevronDown, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { useLookup } from "@/context"
import { copyText } from "@/lib/clipboard"


function CodeChoice({ options, selected, onPick, label }) {
  if (!options.length || (options.length === 1 && selected)) {
    return selected ? <code>{selected}</code> : <span className="hs-row-muted">—</span>
  }
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <Button variant="plain" className="hs-row-choice" aria-label={label}>
        {selected ? <code>{selected}</code> : "Choose code"}
        <ChevronDown size={14} aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent className="hs-row-options" align="start" collisionPadding={12}>
      {options.map(option => <DropdownMenuItem key={option.code} onSelect={() => onPick(option)}>
        <code>{option.code}</code>
        <span>{option.optionLabel || option.short || option.desc}</span>
        {selected === option.code && <Check size={16} aria-hidden="true" />}
      </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
}

function MatchRow({ row, number, onPick, onLine }) {
  const { system, hts, setToast } = useLookup()
  const { query, choices, entry, status, localStatus, lines, tariff, code } = row
  const description = system === "Schedule B" && tariff ? tariff.desc : entry?.optionLabel || entry?.short || (choices.length
    ? row.result.prompt || "Select a six-digit code to complete this entry."
    : "No matching code. Check the product or digits.")

  async function copy() {
    const ok = await copyText(code)
    setToast({ error: !ok, text: ok ? code + " copied to clipboard" : "Copy failed. Select the code to copy it." })
  }
  return <TableRow className="hs-match-row" data-status={status}>
    <TableCell className="hs-row-index">{number}</TableCell>
    <TableCell className="hs-row-query">{query}</TableCell>
    <TableCell className="hs-row-code" data-label="HS code">
      <CodeChoice options={choices} selected={entry?.code} label={`Choose HS code for row ${number}`}
        onPick={onPick} />
    </TableCell>
    {system && <TableCell className="hs-row-tariff" data-label={system + " code"} data-local-status={localStatus}>
      {localStatus === "UNAVAILABLE" ? <span className="hs-row-muted">{localLabels[localStatus]}</span> :
        <CodeChoice options={lines} selected={tariff?.code} label={`Choose ${system} code for row ${number}`}
          onPick={onLine} />}
    </TableCell>}
    <TableCell className="hs-row-description">{description}
      {hts && tariff && <small>{tariff.desc}{tariff.duty ? " · General duty " + tariff.duty : " · Rate not listed"}</small>}
      {localStatus === "PENDING" && <small>Choose from {lines.length} ten-digit {system} codes.</small>}
      {localStatus === "UNAVAILABLE" && <small>No {system} line in this edition.</small>}
    </TableCell>
    <TableCell className="hs-row-status"><span>{labels[status]}</span></TableCell>
    <TableCell className="hs-row-copy">
      {code && <Button variant="ghost" size="sm" title={"Copy " + code}
        aria-label={`Copy ${code} from row ${number}`} onClick={copy}>
        <Copy size={16} aria-hidden="true" />
      </Button>}
    </TableCell>
  </TableRow>
}

export function MatchTable({ rows, onPick, onLine }) {
  const { system } = useLookup()
  return <Table className="hs-matches" aria-label="Classification results">
    <TableHeader>
      <TableRow>
        <TableHead className="hs-row-index">#</TableHead>
        <TableHead className="hs-row-query">Your product</TableHead>
        <TableHead className="hs-row-code">HS code</TableHead>
        {system && <TableHead className="hs-row-tariff">{system} code</TableHead>}
        <TableHead>Description</TableHead>
        <TableHead className="hs-row-status">{system ? "HS status" : "Status"}</TableHead>
        <TableHead className="hs-row-copy"><span className="sr-only">Copy code</span></TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((row, index) => <MatchRow key={index} row={row} number={index + 1}
        onPick={entry => onPick(index, entry)} onLine={line => onLine(index, line)} />)}
    </TableBody>
  </Table>
}
