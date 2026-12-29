import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, CodeXml, LayoutGrid, Package, Search, Truck, Undo2 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { SolutionArt } from "@/solution-art"
import { site, tools } from "@/tools"
import articles from "@/articles.json"

const sections = [
  ["how-to-use", "How to search", Search],
  ["solutions", "Shipping solutions", BriefcaseBusiness],
  ["partners", "Brands & carriers", Truck],
  ["articles", "Articles", BookOpen],
  ["free-tools", "Free tools", LayoutGrid],
]

function GuideNav() {
  const bar = useRef(null)
  const [current, setCurrent] = useState(sections[0][0])
  useEffect(() => {
    const nodes = sections.map(([id]) => document.getElementById(id))
    const byPosition = nodes.slice().reverse()
    function update() {
      const offset = parseFloat(getComputedStyle(bar.current).top) + bar.current.offsetHeight + 4
      const section = byPosition.find(node => node.getBoundingClientRect().top <= offset)
      setCurrent((section || nodes[0]).id)
    }
    const hash = location.hash.slice(1)
    const legacy = ["hs-how-use","hts-how-use","hs-basics","hts-what","hts-compare","country-codes","how-to","hts-determine","hts-mistakes"]
    const target = legacy.includes(hash) ? nodes[0] : nodes.find(node => node.id === hash)
    if (target) target.scrollIntoView({behavior:"instant"})
    update()
    window.addEventListener("scroll", update, {passive:true})
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])
  useEffect(() => {
    const list = bar.current.firstElementChild
    function reveal() {
      const active = list.querySelector("[aria-current]")
      if (list.scrollWidth <= list.clientWidth) return
      const a = active.getBoundingClientRect()
      const b = list.getBoundingClientRect()
      if (a.left < b.left + 16 || a.right > b.right - 16) list.scrollLeft += (a.left + a.right - b.left - b.right) / 2
    }
    const observer = new ResizeObserver(reveal)
    observer.observe(list)
    return () => observer.disconnect()
  }, [current])
  return <div className="hs-guide-bar" ref={bar}>
    <nav aria-label="Lookup resources" className="shell hs-tabs" data-variant="line">
      {sections.map(([id, label, Icon]) =>
        <a className="hs-tab" key={id} href={"#" + id} aria-current={current === id ? "location" : undefined}>
          <Icon size={16} aria-hidden="true"/><span data-label={label}>{label}</span>
        </a>)}
    </nav>
  </div>
}

function Instructions({ system }) {
  const steps = [
    ["Enter or Upload", "Enter one product or code per line, or upload a CSV, XLSX or TXT file with up to 50 items."],
    ["Search " + system + " Codes", "Select Find code. If a row has several matches, compare their descriptions and choose a code."],
    ["Review & Download", "Review the suggested codes. Copy confirmed codes or download the full table as a CSV file."],
  ]
  return <section className="shell resource" id="how-to-use">
    <h2>How to Use Our Free {system} Code Lookup Tool</h2>
    <ol className="lookup-steps">
      {steps.map(([label, copy], index) => <li className="hs-step" key={label}>
        <span aria-hidden="true">0{index+1}</span><h3>{label}</h3><p>{copy}</p>
      </li>)}
    </ol>
    <a className="resource-link" id="guide-lookup" href="#query" onClick={event => {
      event.preventDefault()
      const editor = document.getElementById("query")
      editor.focus({ preventScroll:true })
      editor.scrollIntoView({block:"center"})
    }}>Start a lookup <ArrowRight size={15}/></a>
  </section>
}

const solutions = [
  ["order-tracking", "Order Tracking", "Give customers a branded page to track orders across carriers and receive delivery updates.", Package],
  ["api", "Tracking API", "Connect your store or logistics system to shipment events from multiple carriers with one API.", CodeXml],
  ["returns", "Returns", "Let shoppers request a return or exchange, then manage approvals and track returned parcels in one place.", Undo2],
]

function Solutions() {
  const [vertical, setVertical] = useState(false)
  const [active, setActive] = useState(solutions[0][0])
  const selection = useRef(null)
  const previous = useRef(null)

  function selectSolution(id) {
    // Capture the current visual position, including an interrupted slide.
    previous.current = selection.current?.getBoundingClientRect()
    setActive(id)
  }

  useLayoutEffect(() => {
    const from = previous.current
    const marker = selection.current
    if (!from || !marker || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const to = marker.getBoundingClientRect()
    if (!to.width || !to.height) return
    marker.animate([
      { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})` },
      { transform: "none" },
    ], { duration: 260, easing: "cubic-bezier(.22,.8,.25,1)" })
  }, [active])

  useEffect(() => {
    const media = window.matchMedia("(min-width:768px)")
    const update = () => setVertical(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return <section className="shell resource" id="solutions">
    <h2>Shipping Solutions for Your Business</h2>
    <Tabs value={active} onValueChange={selectSolution} className="solution-tabs" orientation={vertical ? "vertical" : "horizontal"}>
      <TabsList aria-label="Shipping solutions">
        {solutions.map(([id, name, , Icon]) => <TabsTrigger key={id} value={id}>
          {id === active && <span ref={selection} className="solution-selection" aria-hidden="true"/>}
          <span className="solution-icon"><Icon size={18}/></span>{name}<ArrowRight size={16}/>
        </TabsTrigger>)}
      </TabsList>
      {solutions.map(([id, name, description]) => <TabsContent value={id} key={id} forceMount inert={id !== active}>
        <SolutionArt solution={id}/>
        <h3>{name}</h3>
        <p>{description}</p>
        <a href={site + "/" + id} aria-label={"Learn More about " + name}>Learn More <ArrowRight size={16}/></a>
      </TabsContent>)}
    </Tabs>
  </section>
}

const partners = [
  ["brands","Track orders by brand", [["amazon","Amazon"],["shein","SHEIN"],["temu","Temu"],["aliexpress","AliExpress"],["walmart","Walmart"],["ebay","eBay"]]],
  ["carriers","Track packages by carrier", [["usps","USPS"],["dhl","DHL"],["fedex","FedEx"],["ups","UPS"],["china-post","China Post"],["yunexpress","YunExpress"]]],
]

function Partners() {
  return <section className="shell resource" id="partners">
    <h2>More from 17TRACK</h2>
    {partners.map(([type, label, links]) => <div className="partner-group" key={type}>
      <div className="partner-heading">
        <h3>{label}</h3>
        <a href={site + "/" + type}>All {type} <ArrowUpRight size={15}/></a>
      </div>
      <div className="partner-list">
        {links.map(([slug, name]) => <a href={[site,type,slug].join("/")} key={slug}>
          <img width="24" height="24" alt="" loading="lazy" src={"assets/partners/" + slug + ".png"}/>
          {name}<ArrowUpRight aria-hidden="true" size={14}/>
        </a>)}
      </div>
    </div>)}
  </section>
}

// Draw once per visit. Avoid repeating the same three links across refreshes.
function sample(items, key) {
  const pool = [...new Map(items.map(item => [item.url || item.href, item])).values()]
  const take = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
  const picks = Array.from({length:Math.min(pool.length, 3)}, take)
  const signature = () => picks.map(item => item.url || item.href).sort().join("|")
  try {
    if (pool.length && sessionStorage.getItem(key) === signature()) picks[2] = take()
    sessionStorage.setItem(key, signature())
  } catch {}
  return picks
}

export function Guide({ page }) {
  const [posts] = useState(() => sample(articles.filter(post => /hs[ -]?code/i.test(post.title)), "featured-articles"))
  const [related] = useState(() => sample(tools.filter(tool => tool.href !== (page || "index") + ".html"), "featured-tools"))
  return <div className="hs-guide-tabs">
    <GuideNav/>
    <Instructions system={page === "hts" ? "HTS" : page === "schedule-b" ? "Schedule B" : "HS"}/>
    <Solutions/>
    <Partners/>
    <section className="shell resource" id="articles">
      <h2>HS Code &amp; Customs Guides</h2>
      <div className="resource-grid">
        {posts.map(post => <Card asChild key={post.url} className="article-card">
          <a href={post.url} target="_blank" rel="noreferrer">
            <img src={post.image} alt="" loading="lazy" width="480" height="270"/>
            <h3>{post.title}</h3><span>Read Article <ArrowUpRight size={15}/></span>
          </a>
        </Card>)}
      </div>
      <a className="resource-link" target="_blank" rel="noreferrer" href={site + "/blog"}>View All Articles <ArrowUpRight size={15}/></a>
    </section>
    <section className="shell resource" id="free-tools">
      <h2>More Free Tools</h2>
      <div className="resource-grid">
        {related.map(({name, href, description, icon:Icon}) => <Card asChild key={href} className="resource-tool">
          <a href={href}><Icon size={22}/><div><h3>{name}</h3><p>{description}</p></div><ArrowRight size={16}/></a>
        </Card>)}
      </div>
      <a className="resource-link" href="tools.html">All Tools <ArrowRight size={15}/></a>
    </section>
  </div>
}
