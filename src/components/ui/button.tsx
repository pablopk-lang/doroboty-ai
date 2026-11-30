import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/*
 * Ciepły terminal buttons (skill cieply-terminal-ui, .ct-btn). States come from components.css:
 * hover/active overlays, aria-pressed square, dashed disabled. One `default` (primary) per screen.
 * `destructive` is outlined on purpose: red is reserved for errors and "odrzucony" (rule 2b).
 */
const buttonVariants = cva(
  "ct-btn app-btn [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "ct-btn--primary",
        outline: "",
        secondary: "",
        ghost: "app-btn--ghost",
        destructive: "",
        link: "app-btn--link",
      },
      size: {
        default: "",
        xs: "app-btn--sm",
        sm: "app-btn--sm",
        lg: "",
        icon: "ct-btn--icon",
        "icon-xs": "ct-btn--icon app-btn--sm",
        "icon-sm": "ct-btn--icon",
        "icon-lg": "ct-btn--icon",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
