import { CSSProperties } from "react";

export function Card({
  children,
  className = "",
  padded,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`card ${padded ? "card-pad" : ""} ${className}`.trim()}
      style={style}
    >
      {children}
    </div>
  );
}

export function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="stat-card">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}
