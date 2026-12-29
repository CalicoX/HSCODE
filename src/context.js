import { createContext, useContext } from "react"

export const Context = createContext(null)
export const useLookup = () => useContext(Context)

export function scrollToBlock(node) {
  if (!node) return
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  node.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" })
}
