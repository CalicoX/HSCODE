import { FileDown, ListPlus, Paperclip, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { saveCsv } from "@/lib/files"

export function UploadMenu({ file, addSample, sample, busy }) {
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" className="upload-trigger" aria-label="Import a list" title="Upload a list" disabled={busy}>
        <Paperclip size={16} aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent className="hs-editor-menu hs-upload-menu" align="end" side="top" collisionPadding={12}>
      <DropdownMenuItem onSelect={() => file.current.click()}>
        <Upload size={14}/><span>Choose file<small>CSV, XLSX, TXT · ≤ 1 MB</small></span>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={addSample}><ListPlus size={14}/>Try a sample list</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => saveCsv("sample", [["Product"], ...sample.map(line => [line])])}>
        <FileDown size={14}/>Get sample CSV
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
}
