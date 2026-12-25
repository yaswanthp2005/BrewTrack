import QRCode from 'qrcode'

const QR_OPTIONS: QRCode.QRCodeToDataURLOptions = {
  errorCorrectionLevel: 'M',
  margin: 2,
  width: 512,
  color: {
    dark: '#0a0a0a',
    light: '#ffffff',
  },
}

export async function createQrPngDataUrl(payloadUrl: string): Promise<string> {
  return QRCode.toDataURL(payloadUrl, QR_OPTIONS)
}

export async function downloadQrPng(
  payloadUrl: string,
  filename: string,
): Promise<void> {
  const dataUrl = await createQrPngDataUrl(payloadUrl)
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export type QrLabelContent = {
  machineName: string
  machineCode: string
  payloadUrl: string
}

export async function printQrLabel(content: QrLabelContent): Promise<void> {
  const dataUrl = await createQrPngDataUrl(content.payloadUrl)
  const printWindow = window.open('', '_blank', 'noopener,noreferrer,width=480,height=640')
  if (!printWindow) {
    throw new Error('Pop-up blocked. Allow pop-ups to print the label.')
  }

  const title = `${content.machineName} · ${content.machineCode}`
  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: system-ui, sans-serif;
            margin: 0;
            padding: 24px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
          }
          img { width: 240px; height: 240px; }
          h1 { font-size: 1.125rem; margin: 0; text-align: center; }
          p { margin: 0; font-size: 0.875rem; color: #444; font-family: ui-monospace, monospace; }
        </style>
      </head>
      <body>
        <img src="${dataUrl}" alt="Machine QR code" />
        <h1>${escapeHtml(content.machineName)}</h1>
        <p>${escapeHtml(content.machineCode)}</p>
        <script>
          window.onload = () => {
            window.print();
            window.onafterprint = () => window.close();
          };
        </script>
      </body>
    </html>
  `)
  printWindow.document.close()
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}