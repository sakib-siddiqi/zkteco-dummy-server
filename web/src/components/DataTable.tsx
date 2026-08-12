export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      {description && <p className="muted" style={{ margin: 0 }}>{description}</p>}
    </div>
  );
}

export function DataTable({
  children,
  empty,
}: {
  children: React.ReactNode;
  empty?: React.ReactNode;
}) {
  return (
    <div className="card">
      <div className="data-table-wrap">
        <table className="data-table">{children}</table>
      </div>
      {empty}
    </div>
  );
}
