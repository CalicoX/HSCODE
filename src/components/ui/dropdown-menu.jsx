import { DropdownMenu as Menu } from "radix-ui"
import { cn } from "@/lib/utils"

export function DropdownMenu(props) {
  return <Menu.Root data-slot="dropdown-menu" {...props} />
}

export function DropdownMenuTrigger(props) {
  return <Menu.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

export function DropdownMenuContent({ className, sideOffset = 6, ...props }) {
  return <Menu.Portal>
    <Menu.Content data-slot="dropdown-menu-content" sideOffset={sideOffset}
      className={cn("classification-menu", className)} {...props} />
  </Menu.Portal>
}

export function DropdownMenuItem({ className, ...props }) {
  return <Menu.Item data-slot="dropdown-menu-item" className={cn("classification-option", className)} {...props} />
}
