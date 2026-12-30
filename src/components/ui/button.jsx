import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Keep the semantic site classes for the established visual system while
// using Tailwind utilities for the shared shadcn button contract.
const buttonVariants = cva("inline-flex items-center justify-center whitespace-nowrap select-none transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50", {
  variants: {
    variant: {
      default: "btn btn-primary",
      outline: "btn btn-outline",
      ghost: "btn btn-ghost",
      link: "hs-toggle",
      plain: "",
    },
    size: { default: "h-10 px-4", sm: "btn-sm h-9 px-3 text-sm", lg: "btn-lg h-11 px-8" },
  },
  defaultVariants: { variant: "default", size: "default" },
})

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      type={asChild ? undefined : "button"}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
