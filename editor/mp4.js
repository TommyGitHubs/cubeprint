// @ts-check
// Minimal MP4 writer: one video track (H.264 or VP9) at a constant frame rate. No libraries, no DOM.
// The index (moov) goes before the frames, so players can start before the whole file is loaded.

/** @typedef {{data: Uint8Array, key: boolean, time: number}} Sample  one encoded frame, in decoding order; time = µs at which it is shown */

/**
 * @param {{width: number, height: number, fps: number, samples: Sample[], config: VideoDecoderConfig}} o config: as given by VideoEncoder with its first frame
 * @returns {Blob}
 */
export function muxMP4({ width, height, fps, samples, config }) {
  const TICK = 1000; // length of a frame; the timescale is fps × TICK
  const scale = fps * TICK, length = samples.length * TICK;
  const seconds = Math.round((samples.length / fps) * 1000); // movie timescale: ms
  const matrix = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);

  // frames that are shown later than they are decoded (the encoder looked ahead)
  const shifts = samples.map((s, i) => Math.round((s.time / 1e6) * scale) - i * TICK);
  const early = Math.min(0, ...shifts);
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []));

  /** @param {number} dataAt position of the first frame in the file */
  const moov = (dataAt) => box("moov",
    full("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(seconds), u32(0x10000), u16(0x100), zeros(10), matrix, zeros(24), u32(2)),
    box("trak",
      full("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(seconds), zeros(8), u16(0), u16(0), u16(0), u16(0), matrix, u32(width * 65536), u32(height * 65536)),
      early ? box("edts", full("elst", 0, 0, u32(1), u32(seconds), u32(-early), u32(0x10000))) : [],
      box("mdia",
        full("mdhd", 0, 0, u32(0), u32(0), u32(scale), u32(length), u16(0x55c4), u16(0)), // language: undetermined
        full("hdlr", 0, 0, u32(0), ascii("vide"), zeros(12), ascii("Cubeprint\0")),
        box("minf",
          full("vmhd", 0, 1, zeros(8)),
          box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))),
          box("stbl",
            full("stsd", 0, 0, u32(1), sampleEntry(width, height, config)),
            full("stts", 0, 0, u32(1), u32(samples.length), u32(TICK)),
            shifts.some(Boolean) ? full("ctts", 0, 0, u32(samples.length), shifts.flatMap((s) => [...u32(1), ...u32(s - early)])) : [],
            full("stss", 0, 0, u32(keys.length), keys.flatMap(u32)),
            full("stsc", 0, 0, u32(1), u32(1), u32(samples.length), u32(1)), // all frames in one chunk
            full("stsz", 0, 0, u32(0), u32(samples.length), samples.flatMap((s) => u32(s.data.length))),
            full("stco", 0, 0, u32(1), u32(dataAt)))))));

  const ftyp = box("ftyp", ascii("isom"), u32(0x200), ascii("isomiso2mp41"));
  const size = samples.reduce((n, s) => n + s.data.length, 8);
  const head = ftyp.length + moov(0).length + 8;
  const parts = [ftyp, moov(head), [...u32(size), ...ascii("mdat")]].map((p) => Uint8Array.from(p));
  return new Blob(/** @type {BlobPart[]} */ ([...parts, ...samples.map((s) => s.data)]), { type: "video/mp4" });
}

/** How to decode the frames. @param {number} width @param {number} height @param {VideoDecoderConfig} config */
function sampleEntry(width, height, config) {
  const avc = config.codec.startsWith("avc");
  const c = config.colorSpace;
  const colr = c?.primaries && c.transfer && c.matrix
    ? box("colr", ascii("nclx"), u16(COLOR[c.primaries] ?? 2), u16(COLOR[c.transfer] ?? 2), u16(COLOR[c.matrix] ?? 2), [c.fullRange ? 0x80 : 0])
    : [];
  return box(avc ? "avc1" : "vp09",
    zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
    avc ? box("avcC", bytesOf(config.description)) : vpcC(config, c),
    colr);
}

/** VP9 settings from a codec string such as "vp09.00.51.08". @param {VideoDecoderConfig} config @param {VideoColorSpaceInit | undefined} c */
function vpcC(config, c) {
  const [, profile, level, depth] = config.codec.split(".").map(Number);
  return full("vpcC", 1, 0, [profile, level, (depth << 4) | (1 << 1) | (c?.fullRange ? 1 : 0),
    COLOR[c?.primaries ?? ""] ?? 2, COLOR[c?.transfer ?? ""] ?? 2, COLOR[c?.matrix ?? ""] ?? 2], u16(0));
}

/** WebCodecs color names → ISO/IEC 23091-2 numbers. @type {Record<string, number>} */
const COLOR = { bt709: 1, bt470bg: 5, smpte170m: 6, "iec61966-2-1": 13, rgb: 0, bt2020: 9, "bt2020-ncl": 9, linear: 8 };

/** @param {any} d ArrayBuffer or a view on one */
const bytesOf = (d) => [...(ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d))];
const u16 = (/** @type {number} */ v) => [(v >> 8) & 255, v & 255];
const u32 = (/** @type {number} */ v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const zeros = (/** @type {number} */ n) => new Array(n).fill(0);
const ascii = (/** @type {string} */ s) => [...s].map((ch) => ch.charCodeAt(0));
/** @param {string} type @param {...number[]} parts @returns {number[]} */
const box = (type, ...parts) => { const body = parts.flat(); return [...u32(body.length + 8), ...ascii(type), ...body]; };
/** @param {string} type @param {number} version @param {number} flags @param {...number[]} parts */
const full = (type, version, flags, ...parts) => box(type, u32((version << 24) | flags), ...parts);
