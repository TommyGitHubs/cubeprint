// @ts-check
// Export the current page as SVG, PNG, JPG or PDF. No libraries:
// raster formats draw the exported SVG onto a <canvas>; the PDF is a one-page file that
// embeds that JPG (written by hand below), sized to the diagram.
import { download } from "./dom.js";
import { state } from "./store.js";
import { exportSVG } from "./canvas.js";

/** @typedef {"svg" | "png" | "jpg" | "pdf"} Format */

/** Pixels per SVG unit for raster exports (2 = crisp on retina screens and in print). */
const SCALE = 2;
const LS_GRID = "iso.export.grid";

/** Whether exports include the floor grid. On by default; remembered per browser. */
export const exportGrid = () => localStorage.getItem(LS_GRID) !== "0";
/** @param {boolean} on */
export const setExportGrid = (on) => localStorage.setItem(LS_GRID, on ? "1" : "0");

/** @param {Format} format */
export async function exportPage(format) {
  const svg = exportSVG({ grid: exportGrid() });
  const base = `${state.name.split("/").pop()}-${state.pageId}`;
  if (format === "svg") return download(`${base}.svg`, svg, "image/svg+xml");
  const canvas = await rasterize(svg);
  if (format === "png") return download(`${base}.png`, await toBlob(canvas, "image/png"), "image/png");
  const jpg = await toBlob(canvas, "image/jpeg", 0.95);
  if (format === "jpg") return download(`${base}.jpg`, jpg, "image/jpeg");
  const pdf = jpegToPDF(new Uint8Array(await jpg.arrayBuffer()), canvas.width, canvas.height, state.doc?.title ?? base);
  return download(`${base}.pdf`, pdf, "application/pdf");
}

/** @param {string} svg @returns {Promise<HTMLCanvasElement>} */
function rasterize(svg) {
  return new Promise((resolve, reject) => {
    const head = svg.slice(0, svg.indexOf(">")); // the root <svg …> tag only
    const w = Number(head.match(/\swidth="(\d+)"/)?.[1] ?? 800);
    const hgt = Number(head.match(/\sheight="(\d+)"/)?.[1] ?? 600);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(w * SCALE);
      c.height = Math.round(hgt * SCALE);
      const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
      ctx.fillStyle = "#faf6ee";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("could not render the SVG")); };
    img.src = url;
  });
}

/** @param {HTMLCanvasElement} c @param {string} type @param {number} [q] @returns {Promise<Blob>} */
const toBlob = (c, type, q) => new Promise((resolve, reject) =>
  c.toBlob((b) => (b ? resolve(b) : reject(new Error(`could not encode ${type}`))), type, q));

/**
 * Minimal PDF 1.4: one page the size of the image (at 96 dpi → points), the JPG drawn full-page.
 * @param {Uint8Array} jpg @param {number} pxW @param {number} pxH @param {string} title
 */
function jpegToPDF(jpg, pxW, pxH, title) {
  const pt = (px) => +((px / SCALE) * 0.75).toFixed(2); // CSS px → pt
  const W = pt(pxW), H = pt(pxH);
  const enc = new TextEncoder();
  const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  // PDF strings: keep ASCII, escape ( ) \
  const safeTitle = title.replace(/[^\x20-\x7e]/g, "?").replace(/[()\\]/g, "\\$&");
  /** @type {(string | Uint8Array)[][]} objects 1..n, each a list of parts */
  const objs = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, "\nendstream"],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
    [`<< /Title (${safeTitle}) /Producer (Iso Studio) >>`],
  ];
  /** @type {Uint8Array[]} */
  const chunks = [];
  let size = 0;
  const put = (/** @type {string | Uint8Array} */ p) => {
    const b = typeof p === "string" ? enc.encode(p) : p;
    chunks.push(b);
    size += b.length;
  };
  put("%PDF-1.4\n%\xff\xff\n");
  const offsets = objs.map((parts, i) => {
    const at = size;
    put(`${i + 1} 0 obj\n`);
    parts.forEach(put);
    put("\nendobj\n");
    return at;
  });
  const xref = size;
  put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`);
  for (const o of offsets) put(`${String(o).padStart(10, "0")} 00000 n \n`);
  put(`trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}
