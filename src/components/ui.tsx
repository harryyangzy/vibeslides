import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Small, rounded, neutral icon buttons — darker on hover. */
export function IconButton({
  children,
  active,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  active?: boolean;
}) {
  return (
    <button
      {...rest}
      className={[
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-ink transition",
        "hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-35",
        active ? "bg-black/10" : "",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/** A small labelled pill button for less-frequent actions. */
export function TextButton({
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      {...rest}
      className={[
        "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-ink transition",
        "hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-35",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

export function Divider() {
  return <div className="mx-1 h-5 w-px bg-line" />;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
      {children}
    </div>
  );
}
