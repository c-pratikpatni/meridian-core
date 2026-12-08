// HTML → PDF through headless Chromium (Playwright is already a dev dependency).
import { chromium } from '@playwright/test';

// Chromium stamps the build time into /CreationDate and /ModDate; replace the values with a fixed
// date of the same length so the file (and its xref offsets) stay valid and builds are repeatable.
const FIXED_DATE = "D:20000101000000+00'00'";
export function fixDates(buf) {
  const text = buf.toString('latin1');
  return Buffer.from(text.replace(/\/(CreationDate|ModDate) \(([^)]*)\)/g, (m, key, v) => `/${key} (${FIXED_DATE.padEnd(v.length, ' ').slice(0, v.length)})`), 'latin1');
}

export async function htmlToPdf(html) {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '18mm', bottom: '18mm', left: '15mm', right: '15mm' },
    });
    return fixDates(pdf);
  } finally {
    await browser.close();
  }
}
