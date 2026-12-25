// @ts-check
// Export the current page as SVG, PNG, JPG, PDF, animated GIF or MP4 video. No libraries:
// raster formats draw the exported SVG onto a <canvas>; the PDF is a one-page file that
// embeds that JPG (written by hand below), sized to the diagram. Animations: movie.js.
import { download } from "./dom.js";
import { state } from "./store.js";
import { exportSVG } from "./canvas.js";
import { SCALE, SIZES, loopMovie, rasterize, stepsMovie, toGIF, toMP4 } from "./movie.js";

/** @typedef {"svg" | "png" | "jpg" | "pdf"} StillFormat */
/** @typedef {"gif" | "gif-steps" | "mp4" | "mp4-steps"} MovieFormat "-steps" plays the page's steps, the others loop the packets */

const LS_GRID = "iso.export.grid";
const LS_SIZE = "iso.export.size";

/** Whether exports include the floor grid. On by default; remembered per browser. */
export const exportGrid = () => localStorage.getItem(LS_GRID) !== "0";
/** @param {boolean} on */
export const setExportGrid = (on) => localStorage.setItem(LS_GRID, on ? "1" : "0");

/** Size of GIFs and videos. Medium by default; remembered per browser. @returns {keyof SIZES} */
export const exportSize = () => {
  const s = localStorage.getItem(LS_SIZE) ?? "";
  return s in SIZES ? /** @type {keyof SIZES} */ (s) : "medium";
};
/** @param {keyof SIZES} size */
export const setExportSize = (size) => localStorage.setItem(LS_SIZE, size);

const baseName = () => `${state.name.split("/").pop()}-${state.pageId}`;

/** @param {MovieFormat} format @param {(share: number) => void} [onProgress] called with 0–1 while the file is being made */
export async function exportMovie(format, onProgress) {
  const [ext, steps] = format.split("-");
  const o = { size: exportSize(), video: ext === "mp4", grid: exportGrid() };
  const name = `${baseName()}${steps ? "-steps" : ""}.${ext}`;
  const movie = await (steps ? stepsMovie(o) : loopMovie(exportSVG({ grid: o.grid }), o));
  const file = await (o.video ? toMP4 : toGIF)(movie, onProgress);
  download(name, file, file.type);
}

/** @param {StillFormat} format */
export async function exportPage(format) {
  const svg = exportSVG({ grid: exportGrid() });
  const base = baseName();
  if (format === "svg") return download(`${base}.svg`, svg, "image/svg+xml");
  const canvas = await rasterize(svg);
  if (format === "png") return download(`${base}.png`, await toBlob(canvas, "image/png"), "image/png");
  const jpg = await toBlob(canvas, "image/jpeg", 0.95);
  if (format === "jpg") return download(`${base}.jpg`, jpg, "image/jpeg");
  const pdf = jpegToPDF(new Uint8Array(await jpg.arrayBuffer()), canvas.width, canvas.height, state.doc?.title ?? base);
  return download(`${base}.pdf`, pdf, "application/pdf");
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
    [`<< /Title (${safeTitle}) /Producer (Cubeprint) >>`],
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
