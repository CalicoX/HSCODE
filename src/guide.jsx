import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, LayoutGrid, Search, Truck } from "lucide-react"
import { Card } from "@/components/ui/card"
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

function centerTab(tab) {
  const list = tab.parentElement
  if (list.scrollWidth <= list.clientWidth) return
  const item = tab.getBoundingClientRect()
  const viewport = list.getBoundingClientRect()
  // Scroll only the nav. The browser clamps the first and last items to its edges.
  const offset = item.left + item.width / 2 - viewport.left - viewport.width / 2
  list.scrollTo({left:list.scrollLeft + offset})
}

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
  useLayoutEffect(() => {
    const list = bar.current.firstElementChild
    const active = list.querySelector("[aria-current]")
    const observer = new ResizeObserver(() => centerTab(active))
    observer.observe(list)
    observer.observe(active)
    return () => observer.disconnect()
  }, [current])
  return <div className="hs-guide-bar" ref={bar}>
    <nav aria-label="Lookup resources" className="hs-tabs" data-variant="pill">
      {sections.map(([id, label, Icon]) =>
        <a className="hs-tab" key={id} href={"#" + id} aria-current={current === id ? "location" : undefined}
          onClick={event => centerTab(event.currentTarget)}>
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
  ["order-tracking", "Order Tracking", "Give shoppers a branded tracking page with delivery updates for every order."],
  ["api", "Tracking API", "Connect to multiple carriers through one API and get shipment updates via webhooks."],
  ["returns", "Returns", "Let shoppers choose an exchange or refund and track their return in one place."],
]

function Solutions() {
  function revealCard(event) {
    const card = event.currentTarget
    if (card.matches(":focus-visible") && card.parentElement.scrollWidth > card.parentElement.clientWidth) {
      card.scrollIntoView({inline:"center", block:"nearest", behavior:"instant"})
    }
  }
  return <section className="shell resource" id="solutions" aria-labelledby="solutions-title">
    <h2 id="solutions-title">Shipping Solutions for Your Business</h2>
    <div className="solution-grid">
      {solutions.map(([id, name, description]) => <Card key={id} asChild className="solution-card">
        <a href={site + "/" + id} aria-labelledby={"solution-" + id} onFocus={revealCard}>
          <SolutionArt solution={id}/>
          <h3 id={"solution-" + id}>{name}</h3>
          <p>{description}</p>
          <span className="solution-link">Learn More <ArrowRight size={16} aria-hidden="true"/></span>
        </a>
      </Card>)}
    </div>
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
        {related.map(({name, href, description, icon:Icon, iconStart, iconEnd}) => <Card asChild key={href} className="resource-tool">
          <a href={href}>
            <span className="tool-symbol" style={{"--icon-start":iconStart, "--icon-end":iconEnd}} aria-hidden="true">
              <Icon size={21}/>
            </span>
            <div><h3>{name}</h3><p>{description}</p></div>
            <ArrowRight size={16} aria-hidden="true"/>
          </a>
        </Card>)}
      </div>
      <a className="resource-link" href="tools.html">All Tools <ArrowRight size={15}/></a>
    </section>
  </div>
}
