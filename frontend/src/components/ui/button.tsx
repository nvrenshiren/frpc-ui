import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("button", {
  variants: {
    variant: {
      primary: "button-primary",
      outline: "button-outline",
      ghost: "button-ghost",
      danger: "button-danger",
    },
    size: {
      default: "",
      sm: "button-sm",
      icon: "button-icon",
      "icon-sm": "button-icon-sm",
    },
  },
  defaultVariants: { variant: "outline", size: "default" },
});
export function Button({
  variant = "outline",
  size = "default",
  className,
  asChild,
  type = "button",
  ...props
}: ComponentProps<"button"> & {
  variant?: "primary" | "outline" | "ghost" | "danger";
  size?: "default" | "sm" | "icon" | "icon-sm";
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
