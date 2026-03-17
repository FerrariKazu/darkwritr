import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Textarea component props interface
 * Extends default textarea props with additional styling capabilities
 */
interface TextareaProps extends React.ComponentProps<"textarea"> {
  /** Additional CSS classes to apply */
  className?: string;
}

/**
 * A styled textarea component with consistent design system
 * Built with accessibility and theming in mind
 * 
 * @example
 * ```tsx
 * <Textarea placeholder="Enter your description" />
 * <Textarea className="mt-2" rows={4} />
 * ```
 */
function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border file:text-foreground placeholder:text-muted-foreground/60 selection:bg-primary selection:text-primary-foreground aria-invalid:outline-destructive/60 aria-invalid:ring-destructive/20 dark:aria-invalid:outline-destructive dark:aria-invalid:ring-destructive/50 ring-primary/80 dark:ring-primary/50 flex min-h-[80px] w-full rounded-md border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
export type { TextareaProps }