import { BookOpen, CircleHelp, PanelsTopLeft, Smartphone } from "lucide-react"
import { tools } from "@/tools"
import { createRoot } from "react-dom/client"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { Card } from "@/components/ui/card"
import { Guide } from "@/guide"
import { Catalog } from "@/catalog"

// Keep the static questions and directory links available before JavaScript loads.
function FAQ({ items }) {
  return (
    <Accordion type="single" collapsible>
      {items.map(({ question, answer }, index) => (
        <AccordionItem value={String(index)} key={question}>
          <AccordionTrigger><span>{question}</span></AccordionTrigger>
          <AccordionContent><p className="ans">{answer}</p></AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

const faq = document.querySelector(".faq")
if (faq) {
  const items = Array.from(faq.querySelectorAll("details"), item => ({
    question: item.querySelector("summary span").textContent,
    answer: item.querySelector(".ans").textContent,
  }))
  createRoot(faq).render(<FAQ items={items} />)
}

const directory = document.querySelector(".tl-grid")
if (directory) {
  createRoot(directory).render(tools.map(({ icon:Icon, ...tool }) => (
    <Card asChild key={tool.href} className="tl-card">
      <a href={tool.href}>
        <span className="tl-mark" aria-hidden="true"><Icon size={24}/></span>
        <span className="tl-copy">
          <span className="tl-name">{tool.name}</span>
          <span className="tl-desc">{tool.description}</span>
        </span>
      </a>
    </Card>
  )))
}

const guide = document.getElementById("guide-tabs")

const root = document.getElementById("lookup-root")
if (root) {
  const page = document.body.dataset.page
  if (page !== "schedule-b" && new URLSearchParams(location.search).get("direction") === "export") {
    location.replace("schedule-b.html" + location.hash)
  } else {
    createRoot(root).render(<Catalog page={page} />)
  }
}
if (guide) createRoot(guide).render(<Guide page={document.body.dataset.page} />)

// A local preview may be outside the image host’s allowed origins.
const previewIcons = { widget: PanelsTopLeft, api: BookOpen, help: CircleHelp, app: Smartphone }
for (const image of document.querySelectorAll(".nav-mega-shot img[loading=lazy]")) {
  const Glyph = previewIcons[image.closest("[data-preview-panel]").dataset.previewPanel]
  if (!Glyph) continue
  const fallback = () => {
    const frame = image.parentElement
    if (frame) createRoot(frame).render(<Glyph size={64} className="nav-preview-icon" aria-hidden="true" />)
  }
  if (image.complete && !image.naturalWidth) fallback()
  else image.addEventListener("error", fallback, { once: true })
}
