/** Opens a print dialog so the user can save table output as PDF. */
export function printReportTable(title: string, headers: string[], rows: string[][]): void {
  const tableHead = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')
  const tableBody = rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`,
    )
    .join('')

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 1.5rem; color: #111; }
    h1 { font-size: 1.25rem; margin: 0 0 1rem; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f4f4f5; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <table><thead><tr>${tableHead}</tr></thead><tbody>${tableBody}</tbody></table>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`

  const win = window.open('', '_blank', 'noopener,noreferrer')
  if (!win) {
    throw new Error('Allow pop-ups to export PDF, or use CSV export instead.')
  }
  win.document.write(html)
  win.document.close()
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}