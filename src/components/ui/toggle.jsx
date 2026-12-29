import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"
import { Toggle as TogglePrimitive } from "radix-ui"

const toggleVariants = cva("hs-chip")

function Toggle({
  className,
  ...props
}) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
