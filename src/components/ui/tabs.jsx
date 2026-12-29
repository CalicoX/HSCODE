import { Tabs as TabsPrimitive } from "radix-ui"
import { cn } from "@/lib/utils"

export function Tabs({ orientation = "horizontal", ...props }) {
  return <TabsPrimitive.Root data-slot="tabs" orientation={orientation} {...props} />
}

export function TabsList({ className, variant = "default", ...props }) {
  return <TabsPrimitive.List data-slot="tabs-list" data-variant={variant} className={cn("hs-tabs", className)} {...props} />
}

export function TabsTrigger({ className, ...props }) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" className={cn("hs-tab", className)} {...props} />
}

export function TabsContent(props) {
  return <TabsPrimitive.Content data-slot="tabs-content" {...props} />
}
