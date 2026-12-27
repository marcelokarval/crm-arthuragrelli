import type { ReactNode } from "react";

export function Specimen({
  title,
  source,
  children,
}: {
  title: string;
  source: string;
  children: ReactNode;
}) {
  return (
    <div className="review-specimen">
      <div className="review-specimen-heading">
        <h3>{title}</h3>
        <code>{source}</code>
      </div>
      <div className="review-specimen-body">{children}</div>
    </div>
  );
}
