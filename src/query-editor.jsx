import { useLayoutEffect, useRef, useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

// Keep a single native textarea for selection, paste, undo and IME. A row in
// the layer below wraps with the same text metrics as its corresponding line.
export function QueryEditor({ input, draft, onDraft, hint, invalid }) {
  const rows = useRef(null)
  const afterDelete = useRef(null)
  const pointerY = useRef(null)
  const [hovered, setHovered] = useState(-1)
  const [active, setActive] = useState(0)
  const lines = draft.split("\n")

  // The textarea receives the pointer. Use the mirrored row heights so a
  // wrapped description is still one target, even while scrolling.
  function updateHover() {
    const layer = rows.current
    if (pointerY.current === null) return
    const y = pointerY.current - layer.getBoundingClientRect().top + layer.scrollTop
    for (let index = 0; index < layer.children.length; index++) {
      const row = layer.children[index]
      if (y < row.offsetTop + row.offsetHeight) {
        setHovered(index)
        return
      }
    }
    setHovered(-1)
  }
  function clearHover() {
    pointerY.current = null
    setHovered(-1)
  }
  function syncScroll() {
    rows.current.scrollTop = input.current.scrollTop
    updateHover()
  }

  useLayoutEffect(() => {
    const field = input.current
    const layer = rows.current
    function fit() {
      // Native scrollbars take up varying amounts of space across platforms.
      layer.style.width = field.clientWidth + "px"
      syncScroll()
    }
    const observer = new ResizeObserver(fit)
    observer.observe(field)
    fit()
    return () => observer.disconnect()
  }, [input])

  useLayoutEffect(() => {
    const field = input.current
    const restore = afterDelete.current
    if (restore) {
      afterDelete.current = null
      field.focus({ preventScroll: true })
      field.setSelectionRange(restore.position, restore.position)
      field.scrollTop = restore.scroll
    }
    syncScroll()
  }, [draft])

  function remove(index) {
    const field = input.current
    const start = lines.slice(0, index).reduce((total, line) => total + line.length + 1, 0)
    const next = lines.filter((_, i) => i !== index).join("\n")
    afterDelete.current = { position: Math.min(start, next.length), scroll: field.scrollTop }
    setActive(Math.max(0, Math.min(index, lines.length - 2)))
    onDraft(next)
  }

  return <div className="hs-editor"
    onPointerMove={event => {
      if (event.pointerType === "touch") return
      pointerY.current = event.clientY
      updateHover()
    }}
    onPointerLeave={clearHover} onPointerCancel={clearHover}>
    <Textarea id="query" rows={4} ref={input} value={draft} placeholder={hint}
      aria-describedby="query-count query-error" aria-invalid={invalid}
      onChange={event => onDraft(event.target.value,
        event.nativeEvent.inputType === "insertFromPaste" ? "Pasted list" : undefined)}
      onScroll={syncScroll}
      onSelect={event => {
        const { value, selectionStart } = event.currentTarget
        setActive(value.slice(0, selectionStart).split("\n").length - 1)
      }}
      onKeyDown={event => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.metaKey || event.ctrlKey)) return
        event.preventDefault()
        event.currentTarget.form.requestSubmit()
      }}
    />
    <div className="hs-editor-rows" ref={rows}>
      {lines.map((line, index) => <div className="hs-editor-row" key={index}
        data-hovered={hovered === index || undefined}>
        <span aria-hidden="true" className="hs-line-number">{index + 1}</span>
        <span aria-hidden="true" className="hs-line-mirror">{line || "\u200b"}</span>
        {draft && <Button variant="plain" className="hs-remove-line"
          aria-label={"Delete line " + (index + 1)}
          tabIndex={index === active ? 0 : -1}
          onMouseDown={event => event.preventDefault()} onClick={() => remove(index)}>
          <X size={12} aria-hidden="true" />
        </Button>}
      </div>)}
    </div>
  </div>
}
