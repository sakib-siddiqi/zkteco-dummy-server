export function Badge({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "ok" | "off" | "accent" | "danger";
}) {
  const cls =
    tone === "default"
      ? "badge"
      : `badge badge-${tone === "ok" ? "ok" : tone === "off" ? "off" : tone === "accent" ? "accent" : "danger"}`;
  return <span className={cls}>{children}</span>;
}
