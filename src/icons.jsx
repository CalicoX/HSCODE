import { ArrowRight, Check, ChevronDown, CircleAlert, Copy, Info, Search, ShieldCheck, SquareCheckBig } from "lucide-react"

const icons = {
  search: Search, alert: CircleAlert, check: Check, checkSq: SquareCheckBig,
  copy: Copy, info: Info, arrow: ArrowRight, shield: ShieldCheck, chevron: ChevronDown,
}

export function Icon({ name }) {
  const Glyph = icons[name]
  return <Glyph aria-hidden="true" />
}
