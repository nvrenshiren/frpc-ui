import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  const descriptionId = `${htmlFor}-description`;
  const describe = (nodes: ReactNode): ReactNode =>
    Children.map(nodes, (node) => {
      if (!isValidElement<Record<string, unknown>>(node)) return node;
      const props = node.props;
      const changes: Record<string, unknown> = {};
      if (props.id === htmlFor) {
        changes["aria-describedby"] =
          error || hint
            ? [props["aria-describedby"], descriptionId]
                .filter(Boolean)
                .join(" ")
            : props["aria-describedby"];
        if (error) changes["aria-invalid"] = true;
      }
      if (props.children)
        changes.children = describe(props.children as ReactNode);
      return cloneElement(node, changes);
    });
  return (
    <div className={cn("field", className)} data-invalid={error ? true : undefined}>
      <LabelPrimitive.Root htmlFor={htmlFor} className="field-label">
        {label}
      </LabelPrimitive.Root>
      {describe(children)}
      {error ? (
        <p id={descriptionId} className="field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={descriptionId} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
