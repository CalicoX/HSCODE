import { useEffect, useRef, useState } from "react"
import { Copy, Download, RefreshCw, ShieldCheck, FileUp, X } from "lucide-react"
import { Dialog } from "radix-ui"
import { Button } from "@/components/ui/button"
import { useLookup } from "@/context"
import { copyText } from "@/lib/clipboard"
import { exportRows, readList } from "@/lib/files"

export function BatchActions({ rows }) {
  const { system, setToast, search } = useLookup()
  const nextFile = useRef(null)
  const trigger = useRef(null)
  const [challenge, setChallenge] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const codes = rows.map(row => row.code).filter(Boolean)
  // A delayed verification or file read must never act on superseded rows.
  const pending = useRef(null)
  useEffect(() => {
    setBusy(false)
    setChallenge(null)
    return () => pending.current?.abort()
  }, [rows])

  async function replaceFile(event) {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    try {
      const list = await readList(file)
      if (!controller.signal.aborted) search(list, "Uploaded file")
    } catch (error) {
      if (!controller.signal.aborted) setToast({error:true, text:error.message})
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function request(action, answer) {
    if (busy) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/batch-copy", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action, id:challenge?.id, answer}),
        signal:AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      })
      if (response.status === 429) throw Error("Too many attempts. Try again in a minute.")
      if (!response.ok) throw Error()
      const next = await response.json()
      if (controller.signal.aborted) return
      if (!next.allowed) {
        if (!next.image || !next.id) throw Error()
        setChallenge(next)
        if (next.retry) setError("Incorrect or expired code. Try the new image.")
        return
      }
      setChallenge(null)
      const ok = await copyText(codes.join("\n"))
      if (controller.signal.aborted) return
      setToast({ error:!ok, text:ok ? `${codes.length} ${system || "HS"} codes copied` : "Clipboard unavailable. Download the CSV instead." })
    } catch (e) {
      if (controller.signal.aborted) return
      const text = e.message?.startsWith("Too many") ? e.message : "Verification unavailable. Please try again."
      if (challenge) setError(text)
      else setToast({ error:true, text })
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return <div className="batch-actions">
    <input type="file" hidden ref={nextFile} accept=".csv,.txt,.xlsx" onChange={replaceFile} />
    <Button size="sm" variant="ghost" disabled={busy} onClick={() => nextFile.current.click()}>
      <FileUp size={15}/>Classify another file
    </Button>
    {rows.length > 1 && <Button ref={trigger} size="sm" variant="outline" disabled={busy || !codes.length}
      onClick={() => request("copy")} title={`Copy only resolved ${system || "HS"} codes in row order`}>
      <Copy size={15}/>Copy codes ({codes.length})
    </Button>}
    <Button size="sm" variant="outline" onClick={() => exportRows(rows, system)}><Download size={15}/>Download CSV</Button>
    <Dialog.Root open={!!challenge} onOpenChange={open => { if (!open && !busy) setChallenge(null) }}>
      <Dialog.Portal>
        <Dialog.Overlay className="copy-overlay"/>
        <Dialog.Content className="copy-dialog" onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus() }}>
          <Dialog.Close className="copy-close" disabled={busy} aria-label="Close"><X size={18}/></Dialog.Close>
          <ShieldCheck size={26} aria-hidden="true"/>
          <Dialog.Title>Verify your batch copy</Dialog.Title>
          <Dialog.Description>Enter the five characters shown below. Letters can be uppercase or lowercase.</Dialog.Description>
          <form onSubmit={event => {
            event.preventDefault()
            request("answer", event.currentTarget.elements.verification.value)
          }}>
            <div className="verification-image">
              <img src={challenge?.image} width="180" height="56" alt="Verification challenge"/>
              <Button disabled={busy} variant="ghost" aria-label="New image" onClick={() => request("refresh")}><RefreshCw size={16}/></Button>
            </div>
            <input key={challenge?.id} autoFocus required name="verification" autoComplete="off" aria-label="Verification code"
              placeholder="Verification code" minLength={5} maxLength={5}/>
            {error && <p className="hs-error" role="alert">{error}</p>}
            <div className="copy-buttons">
              <Dialog.Close asChild><Button disabled={busy} variant="outline">Cancel</Button></Dialog.Close>
              <Button type="submit" disabled={busy}>Verify and copy</Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </div>
}
