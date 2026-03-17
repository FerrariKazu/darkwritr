import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Button component variants configuration
 * Defines the visual styles for different button types
 */
const buttonVariants = cva(
  "inline-flex items-center duration-100 cursor-default justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/70 active:bg-primary/85",
        destructive:
          "hover:bg-destructive text-destructive-foreground border border-destructive active:bg-destructive/85",
        outline:
          "border border-border bg-secondary hover:bg-secondary/70 active:bg-secondary/85 hover:text-foreground",
        secondary:
          "bg-secondary border border-border text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-secondary/70 hover:text-foreground active:bg-secondary/85",
        link: "text-primary underline-offset-4 hover:underline active:text-primary/85",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

/**
 * Props for the Button component
 * Extends default button props with variant and size options
 */
interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /**
   * If true, renders as a Slot component instead of a button
   * Useful for composing with other components
   */
  asChild?: boolean;
}

/**
 * A versatile button component with multiple variants and sizes
 * Built on top of Radix UI Slot and class-variance-authority
 * 
 * @example
 * ```tsx
 * <Button variant="default" size="lg">Click me</Button>
 * <Button variant="outline" asChild><Link to="/path">Navigate</Link></Button>
 * ```
 */
function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button"

  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants }
export type { ButtonProps }