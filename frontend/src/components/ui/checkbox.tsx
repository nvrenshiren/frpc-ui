import { useId, type ReactNode } from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as LabelPrimitive from "@radix-ui/react-label";
import { Check, Minus } from "lucide-react";

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  disabled,
  ...props
}: {
  checked: boolean | "indeterminate";
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  disabled?: boolean;
  "aria-label"?: string;
  id?: string;
}) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  return (
    <span className="checkbox-field">
      <CheckboxPrimitive.Root
        {...props}
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="checkbox"
      >
        <CheckboxPrimitive.Indicator>
          {checked === "indeterminate" ? (
            <Minus size={12} />
          ) : (
            <Check size={12} />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label && <LabelPrimitive.Root htmlFor={id}>{label}</LabelPrimitive.Root>}
    </span>
  );
}
