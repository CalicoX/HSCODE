import { cn } from "@/lib/utils"

function Textarea({
  className,
  ...props
}) {
  return (
    <textarea
      data-slot="textarea"
      className={cn("hs-textarea block w-full resize-none", className)}
      {...props}
    />
  )
}

export { Textarea }
