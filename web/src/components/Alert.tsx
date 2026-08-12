export function Alert({
  children,
  tone = "error",
}: {
  children: React.ReactNode;
  tone?: "error" | "ok" | "info";
}) {
  return <div className={`alert alert-${tone}`}>{children}</div>;
}

export function Spinner() {
  return <div className="spinner" aria-label="Loading" />;
}
