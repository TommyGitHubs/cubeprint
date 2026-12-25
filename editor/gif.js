// @ts-check
// Animated GIF encoder (GIF89a), written by hand: no libraries, no DOM.
// One palette for the whole file. After the first frame, only pixels that changed are stored.

const CLEAR_INDEX = 255; // palette slot that means "same as the previous frame"
const EXACT = 96; // most used colors kept as they are, so flat fills never shift

/**
 * Pick up to 255 colors for a set of frames.
 * @param {Uint32Array[]} samples RGBA pixels, one 32-bit value each (as read from ImageData on little-endian machines)
 * @param {number[]} [always] colors (0xBBGGRR) that must be in the palette
 * @returns {number[]} colors as 0xBBGGRR
 */
export function buildPalette(samples, always = []) {
  /** @type {Map<number, number>} */ const count = new Map();
  for (const px of samples) {
    for (let i = 0; i < px.length;) {
      const v = px[i], from = i;
      while (i < px.length && px[i] === v) i++;
      const c = v & 0xffffff;
      count.set(c, (count.get(c) ?? 0) + i - from);
    }
  }
  const byUse = [...count].sort((a, b) => b[1] - a[1]);
  const palette = new Set(always);
  const room = CLEAR_INDEX - palette.size;
  for (const [c] of byUse.slice(0, byUse.length <= room ? room : EXACT)) palette.add(c);
  const rest = byUse.filter(([c]) => !palette.has(c));
  for (const c of medianCut(rest, CLEAR_INDEX - palette.size)) palette.add(c);
  return [...palette];
}

/** Split the colors into `n` boxes and average each. @param {[number, number][]} colors [0xBBGGRR, uses] @param {number} n */
function medianCut(colors, n) {
  if (!colors.length || n < 1) return [];
  const measure = (/** @type {[number, number][]} */ list) => {
    let shift = 0, range = -1;
    for (const s of [0, 8, 16]) {
      let lo = 255, hi = 0;
      for (const [c] of list) { const v = (c >> s) & 255; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi - lo > range) { range = hi - lo; shift = s; }
    }
    return { list, shift, range };
  };
  const boxes = [measure(colors)];
  while (boxes.length < n) {
    let at = 0;
    boxes.forEach((b, i) => { if (b.range > boxes[at].range) at = i; });
    const { list, shift, range } = boxes[at];
    if (range <= 0) break;
    list.sort((a, b) => ((a[0] >> shift) & 255) - ((b[0] >> shift) & 255));
    const mid = list.length >> 1;
    boxes.splice(at, 1, measure(list.slice(0, mid)), measure(list.slice(mid)));
  }
  return boxes.map(({ list }) => {
    let r = 0, g = 0, b = 0, w = 0;
    for (const [c, uses] of list) { r += (c & 255) * uses; g += ((c >> 8) & 255) * uses; b += (c >> 16) * uses; w += uses; }
    return Math.round(r / w) | (Math.round(g / w) << 8) | (Math.round(b / w) << 16);
  });
}

/**
 * Streaming encoder: add frames in order, then finish().
 * @param {number} width @param {number} height
 * @param {number[]} palette from buildPalette()
 * @param {number} delay time per frame, in 1/100 s
 */
export function gifEncoder(width, height, palette, delay) {
  /** @type {Uint8Array[]} */ const chunks = [];
  const put = (/** @type {number[]} */ ...bytes) => chunks.push(Uint8Array.from(bytes));
  const ascii = (/** @type {string} */ s) => [...s].map((ch) => ch.charCodeAt(0));
  const u16 = (/** @type {number} */ v) => [v & 255, v >> 8];

  put(...ascii("GIF89a"), ...u16(width), ...u16(height), 0xf7, 0, 0); // 256-color global table
  const table = new Uint8Array(256 * 3);
  palette.forEach((c, i) => table.set([c & 255, (c >> 8) & 255, c >> 16], i * 3));
  chunks.push(table);
  put(0x21, 0xff, 11, ...ascii("NETSCAPE2.0"), 3, 1, 0, 0, 0); // loop forever

  /** @type {Map<number, number>} */ const nearest = new Map(palette.map((c, i) => [c, i]));
  const indexOf = (/** @type {number} */ c) => {
    let best = nearest.get(c);
    if (best !== undefined) return best;
    best = 0;
    let min = Infinity;
    for (let i = 0; i < palette.length; i++) {
      const p = palette[i];
      const dr = (c & 255) - (p & 255), dg = ((c >> 8) & 255) - ((p >> 8) & 255), db = (c >> 16) - (p >> 16);
      const dist = 2 * dr * dr + 4 * dg * dg + 3 * db * db; // the eye is most sensitive to green
      if (dist < min) { min = dist; best = i; }
    }
    nearest.set(c, best);
    return best;
  };

  const shown = new Uint8Array(width * height).fill(CLEAR_INDEX); // palette index on screen
  /** @type {Uint32Array | null} */ let last = null;

  return {
    /**
     * @param {Uint32Array} px width × height RGBA pixels; must not be reused by the caller
     * @param {number} [hold] time of this frame in 1/100 s, when it differs from `delay`
     */
    add(px, hold = delay) {
      const out = new Uint8Array(px.length).fill(CLEAR_INDEX);
      let x0 = width, x1 = -1, y0 = height, y1 = -1;
      for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
        if (last && last[i] === px[i]) continue;
        const c = indexOf(px[i] & 0xffffff);
        if (c === shown[i]) continue;
        shown[i] = out[i] = c;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
      last = px;
      if (x1 < 0) x0 = x1 = y0 = y1 = 0; // nothing moved: a 1×1 see-through frame keeps the timing
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      const crop = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) crop.set(out.subarray((y0 + y) * width + x0, (y0 + y) * width + x0 + w), y * w);
      put(0x21, 0xf9, 4, 0x05, ...u16(hold), CLEAR_INDEX, 0); // keep the previous frame, index 255 is transparent
      put(0x2c, ...u16(x0), ...u16(y0), ...u16(w), ...u16(h), 0, 8);
      chunks.push(lzw(crop));
    },
    finish() {
      put(0x3b);
      return new Blob(/** @type {BlobPart[]} */ (chunks), { type: "image/gif" });
    },
  };
}

const HASH = 1 << 14; // open-addressing table for at most 4096 codes
const keys = new Int32Array(HASH), codes = new Uint16Array(HASH);

/** LZW-compress 8-bit indexes into GIF sub-blocks (≤ 255 bytes each, then a 0). @param {Uint8Array} data */
function lzw(data) {
  const CLEAR = 256, END = 257;
  let out = new Uint8Array(4096), len = 1, block = 0; // block = position of the current sub-block's length byte
  let bits = 0, nbits = 0, size = 9, next = 258;
  const byte = (/** @type {number} */ b) => {
    if (len + 2 > out.length) { const bigger = new Uint8Array(out.length * 2); bigger.set(out); out = bigger; }
    out[len++] = b;
    if (len - block === 256) { out[block] = 255; block = len++; }
  };
  const code = (/** @type {number} */ c) => {
    bits |= c << nbits;
    nbits += size;
    while (nbits >= 8) { byte(bits & 255); bits >>>= 8; nbits -= 8; }
  };
  keys.fill(-1);
  code(CLEAR);
  let prefix = data[0];
  for (let i = 1; i < data.length; i++) {
    const key = (prefix << 8) | data[i];
    let slot = (key * 0x9e3779b1) >>> 18;
    while (keys[slot] !== -1 && keys[slot] !== key) slot = (slot + 1) & (HASH - 1);
    if (keys[slot] === key) { prefix = codes[slot]; continue; }
    code(prefix);
    if (next < 4096) {
      if (next === 1 << size) size++;
      keys[slot] = key;
      codes[slot] = next++;
    } else {
      code(CLEAR);
      keys.fill(-1);
      size = 9;
      next = 258;
    }
    prefix = data[i];
  }
  code(prefix);
  if (next === 1 << size && size < 12) size++; // the decoder adds one more entry before reading END
  code(END);
  if (nbits > 0) byte(bits & 255);
  const used = len - block - 1;
  if (used) { out[block] = used; out[len++] = 0; } else out[block] = 0;
  return out.slice(0, len);
}
