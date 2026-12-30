export function DataTable({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = "No items to show.",
  ariaLabel,
}) {
  if (loading) {
    return (
      <div className="table-empty" role="status" aria-live="polite">
        <div style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
          <span className="spinner" aria-hidden="true" />
          <span>Loading…</span>
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return <div className="table-empty">{emptyMessage}</div>;
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table" aria-label={ariaLabel}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.className}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
