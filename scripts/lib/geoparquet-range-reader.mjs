import zlib from 'node:zlib';

/**
 * Pure Node.js v24 GeoParquet HTTP Range reader.
 * Zero external dependencies — uses built-in fetch + node:zlib (incl. native zstd).
 *
 * Supports:
 *   - Thrift Compact Protocol Parquet footer & page headers
 *   - Row-group bbox statistics pruning (bbox.xmin/xmax/ymin/ymax)
 *   - Column pruning (reads only requested leaf columns)
 *   - UNCOMPRESSED (0), SNAPPY (1), GZIP (2), ZSTD (6)
 *   - DICTIONARY_PAGE (2), DATA_PAGE (0), DATA_PAGE_V2 (3)
 *   - PLAIN (0), PLAIN_DICTIONARY (2), RLE (3), DELTA_BINARY_PACKED (5),
 *     DELTA_LENGTH_BYTE_ARRAY (6), DELTA_BYTE_ARRAY (7), RLE_DICTIONARY (8),
 *     BYTE_STREAM_SPLIT (9)
 *   - ISO/EWKB Polygon & MultiPolygon decoder -> GeoJSON
 */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchFileSize(url, retries = 3) {
  let lastErr;
  for (let a = 1; a <= retries; a++) {
    try {
      const r = await fetch(url, { method: 'HEAD' });
      if (r.ok) {
        const cl = Number(r.headers.get('content-length'));
        if (Number.isFinite(cl) && cl > 0) return cl;
      }
      // Fallback: 1-byte range request
      const rr = await fetch(url, { headers: { Range: 'bytes=0-0' } });
      if (rr.status === 206) {
        const cr = rr.headers.get('content-range') || '';
        const m = cr.match(/\/(\d+)$/);
        if (m) return Number(m[1]);
      }
      throw new Error(`Unable to determine size (HTTP ${r.status})`);
    } catch (e) {
      lastErr = e;
      if (a < retries) await sleep(600 * a);
    }
  }
  throw lastErr;
}

export async function fetchRange(url, start, end, retries = 4) {
  if (end < start) return Buffer.alloc(0);
  let lastErr;
  for (let a = 1; a <= retries; a++) {
    try {
      const r = await fetch(url, { headers: { Range: `bytes=${start}-${end}` } });
      if (r.status === 206 || r.status === 200) {
        const ab = await r.arrayBuffer();
        const buf = Buffer.from(ab);
        if (r.status === 200 && buf.length > end - start + 1) {
          return buf.subarray(start, end + 1);
        }
        return buf;
      }
      throw new Error(`HTTP ${r.status} for range ${start}-${end}`);
    } catch (e) {
      lastErr = e;
      if (a < retries) await sleep(800 * a);
    }
  }
  throw lastErr;
}

// ---------------------------------------------------------------------------
// Thrift Compact Protocol Reader
// ---------------------------------------------------------------------------

class ThriftReader {
  constructor(buf, offset = 0) {
    this.buf = buf;
    this.pos = offset;
  }

  readByte() {
    return this.buf[this.pos++];
  }

  readVarintBig() {
    let shift = 0n;
    let result = 0n;
    while (true) {
      const b = this.buf[this.pos++];
      result |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7n;
    }
    return result;
  }

  readVarint() {
    let shift = 0;
    let result = 0;
    while (true) {
      const b = this.buf[this.pos++];
      result |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return result >>> 0;
  }

  readZigzagI32() {
    const n = this.readVarint();
    return (n >>> 1) ^ -(n & 1);
  }

  readZigzagI64() {
    const n = this.readVarintBig();
    const v = (n >> 1n) ^ -(n & 1n);
    const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
    const minSafe = BigInt(Number.MIN_SAFE_INTEGER);
    if (v <= maxSafe && v >= minSafe) return Number(v);
    return v;
  }

  readBinary() {
    const len = this.readVarint();
    const out = this.buf.subarray(this.pos, this.pos + len);
    this.pos += len;
    return out;
  }

  readString() {
    return this.readBinary().toString('utf8');
  }

  readDouble() {
    const v = this.buf.readDoubleLE(this.pos);
    this.pos += 8;
    return v;
  }

  skip(type) {
    switch (type) {
      case 1:
      case 2:
        return;
      case 3:
        this.pos += 1;
        return;
      case 4:
      case 5:
        this.readVarint();
        return;
      case 6:
        this.readVarintBig();
        return;
      case 7:
        this.pos += 8;
        return;
      case 8: {
        const len = this.readVarint();
        this.pos += len;
        return;
      }
      case 9:
      case 10: {
        const h = this.readByte();
        let sz = (h >> 4) & 0x0f;
        const elemType = h & 0x0f;
        if (sz === 15) sz = this.readVarint();
        for (let i = 0; i < sz; i++) this.skip(elemType);
        return;
      }
      case 11: {
        const sz = this.readVarint();
        if (sz > 0) {
          const kv = this.readByte();
          const kt = (kv >> 4) & 0x0f;
          const vt = kv & 0x0f;
          for (let i = 0; i < sz; i++) {
            this.skip(kt);
            this.skip(vt);
          }
        }
        return;
      }
      case 12: {
        let lastId = 0;
        while (true) {
          const h = this.readByte();
          if (h === 0) break;
          const t = h & 0x0f;
          const d = (h >> 4) & 0x0f;
          lastId = d === 0 ? this.readZigzagI32() : lastId + d;
          this.skip(t);
        }
        return;
      }
      default:
        throw new Error(`Unsupported Thrift compact type ${type} at pos ${this.pos}`);
    }
  }

  readStruct(onField) {
    let lastId = 0;
    while (true) {
      const h = this.readByte();
      if (h === 0) break;
      const type = h & 0x0f;
      const delta = (h >> 4) & 0x0f;
      const fieldId = delta === 0 ? this.readZigzagI32() : lastId + delta;
      lastId = fieldId;
      if (type === 1) {
        onField(fieldId, type, true);
      } else if (type === 2) {
        onField(fieldId, type, false);
      } else {
        onField(fieldId, type, null);
      }
    }
  }

  readList(readItem) {
    const h = this.readByte();
    let sz = (h >> 4) & 0x0f;
    const elemType = h & 0x0f;
    if (sz === 15) sz = this.readVarint();
    const out = new Array(sz);
    for (let i = 0; i < sz; i++) out[i] = readItem(elemType);
    return out;
  }
}

function readSchemaElement(r) {
  const el = {};
  r.readStruct((id, type) => {
    switch (id) {
      case 1: el.type = r.readZigzagI32(); break;
      case 2: el.type_length = r.readZigzagI32(); break;
      case 3: el.repetition_type = r.readZigzagI32(); break;
      case 4: el.name = r.readString(); break;
      case 5: el.num_children = r.readZigzagI32(); break;
      case 6: el.converted_type = r.readZigzagI32(); break;
      default: r.skip(type);
    }
  });
  return el;
}

function readStatistics(r) {
  const st = {};
  r.readStruct((id, type) => {
    switch (id) {
      case 1: st.max = r.readBinary(); break;
      case 2: st.min = r.readBinary(); break;
      case 3: st.null_count = r.readZigzagI64(); break;
      case 4: st.distinct_count = r.readZigzagI64(); break;
      case 5: st.max_value = r.readBinary(); break;
      case 6: st.min_value = r.readBinary(); break;
      default: r.skip(type);
    }
  });
  return st;
}

function readColumnMetaData(r) {
  const m = {};
  r.readStruct((id, type) => {
    switch (id) {
      case 1: m.type = r.readZigzagI32(); break;
      case 2: m.encodings = r.readList(() => r.readZigzagI32()); break;
      case 3: m.path_in_schema = r.readList(() => r.readString()); break;
      case 4: m.codec = r.readZigzagI32(); break;
      case 5: m.num_values = r.readZigzagI64(); break;
      case 6: m.total_uncompressed_size = r.readZigzagI64(); break;
      case 7: m.total_compressed_size = r.readZigzagI64(); break;
      case 9: m.data_page_offset = r.readZigzagI64(); break;
      case 10: m.index_page_offset = r.readZigzagI64(); break;
      case 11: m.dictionary_page_offset = r.readZigzagI64(); break;
      case 12: m.statistics = readStatistics(r); break;
      default: r.skip(type);
    }
  });
  return m;
}

function readColumnChunk(r) {
  const c = {};
  r.readStruct((id, type) => {
    switch (id) {
      case 1: c.file_path = r.readString(); break;
      case 2: c.file_offset = r.readZigzagI64(); break;
      case 3: c.meta_data = readColumnMetaData(r); break;
      default: r.skip(type);
    }
  });
  return c;
}

function readRowGroup(r) {
  const rg = { columns: [] };
  r.readStruct((id, type) => {
    switch (id) {
      case 1: rg.columns = r.readList(() => readColumnChunk(r)); break;
      case 2: rg.total_byte_size = r.readZigzagI64(); break;
      case 3: rg.num_rows = r.readZigzagI64(); break;
      default: r.skip(type);
    }
  });
  return rg;
}

function readFileMetaData(buf) {
  const r = new ThriftReader(buf, 0);
  const meta = { schema: [], row_groups: [], key_value_metadata: [] };
  r.readStruct((id, type) => {
    switch (id) {
      case 1: meta.version = r.readZigzagI32(); break;
      case 2: meta.schema = r.readList(() => readSchemaElement(r)); break;
      case 3: meta.num_rows = r.readZigzagI64(); break;
      case 4: meta.row_groups = r.readList(() => readRowGroup(r)); break;
      case 5:
        meta.key_value_metadata = r.readList(() => {
          const kv = {};
          r.readStruct((kid, ktype) => {
            if (kid === 1) kv.key = r.readString();
            else if (kid === 2) kv.value = r.readString();
            else r.skip(ktype);
          });
          return kv;
        });
        break;
      case 6: meta.created_by = r.readString(); break;
      default: r.skip(type);
    }
  });
  return meta;
}

function readPageHeader(buf, offset) {
  const r = new ThriftReader(buf, offset);
  const hdr = {};
  r.readStruct((id, type) => {
    switch (id) {
      case 1: hdr.type = r.readZigzagI32(); break;
      case 2: hdr.uncompressed_page_size = r.readZigzagI32(); break;
      case 3: hdr.compressed_page_size = r.readZigzagI32(); break;
      case 4: hdr.crc = r.readZigzagI32(); break;
      case 5: {
        const dp = {};
        r.readStruct((pid, ptype) => {
          switch (pid) {
            case 1: dp.num_values = r.readZigzagI32(); break;
            case 2: dp.encoding = r.readZigzagI32(); break;
            case 3: dp.definition_level_encoding = r.readZigzagI32(); break;
            case 4: dp.repetition_level_encoding = r.readZigzagI32(); break;
            default: r.skip(ptype);
          }
        });
        hdr.data_page_header = dp;
        break;
      }
      case 7: {
        const dcp = {};
        r.readStruct((pid, ptype) => {
          switch (pid) {
            case 1: dcp.num_values = r.readZigzagI32(); break;
            case 2: dcp.encoding = r.readZigzagI32(); break;
            default: r.skip(ptype);
          }
        });
        hdr.dictionary_page_header = dcp;
        break;
      }
      case 8: {
        const dp2 = { is_compressed: true };
        r.readStruct((pid, ptype, boolVal) => {
          switch (pid) {
            case 1: dp2.num_values = r.readZigzagI32(); break;
            case 2: dp2.num_nulls = r.readZigzagI32(); break;
            case 3: dp2.num_rows = r.readZigzagI32(); break;
            case 4: dp2.encoding = r.readZigzagI32(); break;
            case 5: dp2.definition_levels_byte_length = r.readZigzagI32(); break;
            case 6: dp2.repetition_levels_byte_length = r.readZigzagI32(); break;
            case 7: dp2.is_compressed = boolVal !== null ? boolVal : Boolean(r.readByte()); break;
            default: r.skip(ptype);
          }
        });
        hdr.data_page_header_v2 = dp2;
        break;
      }
      default: r.skip(type);
    }
  });
  return { hdr, endOffset: r.pos };
}

// ---------------------------------------------------------------------------
// Schema Tree (defLevel / repLevel calculation)
// ---------------------------------------------------------------------------

function buildSchemaLeaves(schema) {
  let idx = 0;
  const leaves = new Map();

  function walk(pathParts, maxDef, maxRep, isRoot) {
    const el = schema[idx++];
    let nextDef = maxDef;
    let nextRep = maxRep;
    if (!isRoot) {
      if (el.repetition_type === 1) nextDef++;
      else if (el.repetition_type === 2) {
        nextDef++;
        nextRep++;
      }
    }
    const nextPath = isRoot ? [] : [...pathParts, el.name];
    if (el.num_children && el.num_children > 0) {
      for (let i = 0; i < el.num_children; i++) walk(nextPath, nextDef, nextRep, false);
    } else if (!isRoot) {
      const key = nextPath.join('.');
      leaves.set(key, {
        path: key,
        pathParts: nextPath,
        type: el.type,
        typeLength: el.type_length || 0,
        convertedType: el.converted_type,
        maxDef: nextDef,
        maxRep: nextRep,
      });
    }
  }

  walk([], 0, 0, true);
  return leaves;
}

// ---------------------------------------------------------------------------
// Decompressors (Snappy pure JS + native zlib gzip/zstd)
// ---------------------------------------------------------------------------

function snappyDecompress(src, expectedLen) {
  let pos = 0;
  // Skip varint uncompressed length
  let len = 0;
  let shift = 0;
  while (pos < src.length) {
    const b = src[pos++];
    len |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7;
  }
  const out = Buffer.allocUnsafe(expectedLen || len);
  let op = 0;
  while (pos < src.length) {
    const tag = src[pos++];
    const kind = tag & 0x03;
    if (kind === 0) {
      // Literal
      let litLen = tag >> 2;
      if (litLen < 60) {
        litLen += 1;
      } else {
        const extra = litLen - 59;
        let v = 0;
        for (let i = 0; i < extra; i++) v |= src[pos++] << (8 * i);
        litLen = v + 1;
      }
      src.copy(out, op, pos, pos + litLen);
      pos += litLen;
      op += litLen;
    } else {
      let copyLen, copyOff;
      if (kind === 1) {
        copyLen = ((tag >> 2) & 0x07) + 4;
        copyOff = ((tag >> 5) << 8) | src[pos++];
      } else if (kind === 2) {
        copyLen = (tag >> 2) + 1;
        copyOff = src[pos] | (src[pos + 1] << 8);
        pos += 2;
      } else {
        copyLen = (tag >> 2) + 1;
        copyOff = src.readUInt32LE(pos);
        pos += 4;
      }
      let ref = op - copyOff;
      for (let i = 0; i < copyLen; i++) out[op++] = out[ref++];
    }
  }
  return op === out.length ? out : out.subarray(0, op);
}

function decompress(buf, codec, uncompressedSize) {
  if (codec === 0) return buf;
  if (codec === 1) return snappyDecompress(buf, uncompressedSize);
  if (codec === 2) return zlib.gunzipSync(buf);
  if (codec === 6) return zlib.zstdDecompressSync(buf);
  throw new Error(`Unsupported Parquet compression codec: ${codec}`);
}

// ---------------------------------------------------------------------------
// RLE / Bit-Packed Hybrid & Value Decoders
// ---------------------------------------------------------------------------

function bitWidthForMax(maxVal) {
  if (maxVal <= 0) return 0;
  return 32 - Math.clz32(maxVal);
}

function readRleHybrid(buf, start, end, bitWidth, count) {
  const out = new Int32Array(count);
  if (bitWidth === 0 || count === 0) return out;
  let pos = start;
  let written = 0;
  const byteWidth = Math.ceil(bitWidth / 8);

  while (written < count && pos < end) {
    // Read unsigned varint header
    let h = 0;
    let shift = 0;
    while (pos < end) {
      const b = buf[pos++];
      h |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    h >>>= 0;

    if ((h & 1) === 0) {
      // RLE run
      const runLen = h >>> 1;
      let val = 0;
      for (let i = 0; i < byteWidth; i++) val |= buf[pos++] << (8 * i);
      const limit = Math.min(count, written + runLen);
      for (let i = written; i < limit; i++) out[i] = val;
      written = limit;
    } else {
      // Bit-packed run
      const numGroups = h >>> 1;
      const numVals = numGroups * 8;
      const totalBytes = numGroups * bitWidth;
      let bitPos = 0;
      const mask = bitWidth >= 32 ? 0xffffffff : (1 << bitWidth) - 1;
      const limit = Math.min(count, written + numVals);
      for (let i = written; i < limit; i++) {
        let val = 0;
        let bitsLeft = bitWidth;
        let outShift = 0;
        while (bitsLeft > 0) {
          const byteIdx = pos + (bitPos >> 3);
          const bitInByte = bitPos & 7;
          const take = Math.min(bitsLeft, 8 - bitInByte);
          const chunk = (buf[byteIdx] >> bitInByte) & ((1 << take) - 1);
          val |= chunk << outShift;
          bitPos += take;
          outShift += take;
          bitsLeft -= take;
        }
        out[i] = val & mask;
      }
      pos += totalBytes;
      written = limit;
    }
  }
  return out;
}

function readPlainValues(buf, offset, type, count, typeLength, asString) {
  const out = new Array(count);
  let pos = offset;
  if (type === 0) {
    // BOOLEAN bit-packed
    for (let i = 0; i < count; i++) {
      out[i] = ((buf[pos + (i >> 3)] >> (i & 7)) & 1) === 1;
    }
    pos += Math.ceil(count / 8);
  } else if (type === 1) {
    for (let i = 0; i < count; i++, pos += 4) out[i] = buf.readInt32LE(pos);
  } else if (type === 2) {
    for (let i = 0; i < count; i++, pos += 8) out[i] = Number(buf.readBigInt64LE(pos));
  } else if (type === 4) {
    for (let i = 0; i < count; i++, pos += 4) out[i] = buf.readFloatLE(pos);
  } else if (type === 5) {
    for (let i = 0; i < count; i++, pos += 8) out[i] = buf.readDoubleLE(pos);
  } else if (type === 6) {
    for (let i = 0; i < count; i++) {
      const len = buf.readUInt32LE(pos);
      pos += 4;
      const slice = buf.subarray(pos, pos + len);
      pos += len;
      out[i] = asString ? slice.toString('utf8') : Buffer.from(slice);
    }
  } else if (type === 7) {
    for (let i = 0; i < count; i++) {
      const slice = buf.subarray(pos, pos + typeLength);
      pos += typeLength;
      out[i] = asString ? slice.toString('utf8') : Buffer.from(slice);
    }
  } else {
    throw new Error(`Unsupported PLAIN physical type ${type}`);
  }
  return { values: out, endOffset: pos };
}

function readUleb128Big(buf, state) {
  let shift = 0n;
  let result = 0n;
  while (true) {
    const b = buf[state.pos++];
    result |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7n;
  }
  return result;
}

function readZigzagBig(buf, state) {
  const n = readUleb128Big(buf, state);
  return (n >> 1n) ^ -(n & 1n);
}

function decodeDeltaBinaryPacked(buf, offset) {
  const st = { pos: offset };
  const blockSize = Number(readUleb128Big(buf, st));
  const miniblocksPerBlock = Number(readUleb128Big(buf, st));
  const totalValues = Number(readUleb128Big(buf, st));
  let firstVal = readZigzagBig(buf, st);

  const values = new Array(totalValues);
  if (totalValues === 0) return { values, endOffset: st.pos };
  values[0] = Number(firstVal);
  let produced = 1;
  let prev = firstVal;
  const miniSize = blockSize / miniblocksPerBlock;

  while (produced < totalValues) {
    const minDelta = readZigzagBig(buf, st);
    const bitWidths = new Uint8Array(miniblocksPerBlock);
    for (let m = 0; m < miniblocksPerBlock; m++) bitWidths[m] = buf[st.pos++];

    for (let m = 0; m < miniblocksPerBlock && produced < totalValues; m++) {
      const bw = bitWidths[m];
      const bytesInMini = (miniSize * bw) / 8;
      let bitPos = 0;
      for (let i = 0; i < miniSize && produced < totalValues; i++) {
        let delta = 0n;
        if (bw > 0) {
          let bitsLeft = bw;
          let outShift = 0n;
          while (bitsLeft > 0) {
            const byteIdx = st.pos + (bitPos >> 3);
            const bitInByte = bitPos & 7;
            const take = Math.min(bitsLeft, 8 - bitInByte);
            const chunk = BigInt((buf[byteIdx] >> bitInByte) & ((1 << take) - 1));
            delta |= chunk << outShift;
            bitPos += take;
            outShift += BigInt(take);
            bitsLeft -= take;
          }
        }
        prev = prev + minDelta + delta;
        values[produced++] = Number(prev);
      }
      st.pos += bytesInMini;
    }
  }
  return { values, endOffset: st.pos };
}

function decodeDeltaLengthByteArray(buf, offset, count, asString) {
  const { values: lens, endOffset } = decodeDeltaBinaryPacked(buf, offset);
  let pos = endOffset;
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const len = lens[i];
    const slice = buf.subarray(pos, pos + len);
    pos += len;
    out[i] = asString ? slice.toString('utf8') : Buffer.from(slice);
  }
  return out;
}

function decodeDeltaByteArray(buf, offset, count, asString) {
  const p = decodeDeltaBinaryPacked(buf, offset);
  const s = decodeDeltaBinaryPacked(buf, p.endOffset);
  let pos = s.endOffset;
  const out = new Array(count);
  let prevBuf = Buffer.alloc(0);
  for (let i = 0; i < count; i++) {
    const prefLen = p.values[i];
    const sufLen = s.values[i];
    const next = Buffer.allocUnsafe(prefLen + sufLen);
    if (prefLen > 0) prevBuf.copy(next, 0, 0, prefLen);
    if (sufLen > 0) buf.copy(next, prefLen, pos, pos + sufLen);
    pos += sufLen;
    prevBuf = next;
    out[i] = asString ? next.toString('utf8') : next;
  }
  return out;
}

function decodeByteStreamSplit(buf, offset, type, count) {
  const width = type === 5 || type === 2 ? 8 : 4;
  const tmp = Buffer.allocUnsafe(count * width);
  for (let i = 0; i < count; i++) {
    for (let b = 0; b < width; b++) {
      tmp[i * width + b] = buf[offset + b * count + i];
    }
  }
  return readPlainValues(tmp, 0, type, count, width, false).values;
}

function decodeStatValue(buf, type) {
  if (!buf || buf.length === 0) return null;
  if (type === 4 && buf.length >= 4) return buf.readFloatLE(0);
  if (type === 5 && buf.length >= 8) return buf.readDoubleLE(0);
  if (type === 1 && buf.length >= 4) return buf.readInt32LE(0);
  if (type === 2 && buf.length >= 8) return Number(buf.readBigInt64LE(0));
  return null;
}

// ---------------------------------------------------------------------------
// Column Chunk Reader (returns flat values + optional repLevels for lists)
// ---------------------------------------------------------------------------

async function readColumnChunkValues(url, chunk, leaf, asString = false) {
  const meta = chunk.meta_data;
  const hasDict =
    meta.dictionary_page_offset !== undefined &&
    meta.dictionary_page_offset > 0 &&
    meta.dictionary_page_offset < meta.data_page_offset;
  const start = hasDict ? meta.dictionary_page_offset : meta.data_page_offset;
  const size = meta.total_compressed_size;
  const raw = await fetchRange(url, start, start + size - 1);

  let pos = 0;
  let dict = null;
  let valuesRead = 0;
  const totalValues = meta.num_values;
  const allVals = [];
  const allDefs = leaf.maxDef > 0 ? [] : null;
  const allReps = leaf.maxRep > 0 ? [] : null;
  const defBW = bitWidthForMax(leaf.maxDef);
  const repBW = bitWidthForMax(leaf.maxRep);

  while (pos < raw.length && valuesRead < totalValues) {
    const { hdr, endOffset } = readPageHeader(raw, pos);
    pos = endOffset;
    const compLen = hdr.compressed_page_size;
    const uncompLen = hdr.uncompressed_page_size;
    const pageRaw = raw.subarray(pos, pos + compLen);
    pos += compLen;

    if (hdr.type === 2) {
      // DICTIONARY_PAGE
      const pageBuf = decompress(pageRaw, meta.codec, uncompLen);
      dict = readPlainValues(pageBuf, 0, leaf.type, hdr.dictionary_page_header.num_values, leaf.typeLength, asString).values;
      continue;
    }

    if (hdr.type === 0) {
      // DATA_PAGE (v1)
      const dp = hdr.data_page_header;
      const n = dp.num_values;
      const pageBuf = decompress(pageRaw, meta.codec, uncompLen);
      let pOff = 0;
      let reps = null;
      let defs = null;

      if (leaf.maxRep > 0) {
        const repLen = pageBuf.readUInt32LE(pOff);
        pOff += 4;
        reps = readRleHybrid(pageBuf, pOff, pOff + repLen, repBW, n);
        pOff += repLen;
      }
      if (leaf.maxDef > 0) {
        const defLen = pageBuf.readUInt32LE(pOff);
        pOff += 4;
        defs = readRleHybrid(pageBuf, pOff, pOff + defLen, defBW, n);
        pOff += defLen;
      }

      let nonNull = n;
      if (defs) {
        nonNull = 0;
        for (let i = 0; i < n; i++) if (defs[i] === leaf.maxDef) nonNull++;
      }

      const decoded = decodeEncodedValues(pageBuf, pOff, pageBuf.length, dp.encoding, leaf, dict, nonNull, asString);
      if (allReps) for (let i = 0; i < n; i++) allReps.push(reps[i]);
      if (allDefs) for (let i = 0; i < n; i++) allDefs.push(defs[i]);
      let vi = 0;
      for (let i = 0; i < n; i++) {
        allVals.push(defs && defs[i] !== leaf.maxDef ? null : decoded[vi++]);
      }
      valuesRead += n;
    } else if (hdr.type === 3) {
      // DATA_PAGE_V2
      const dp2 = hdr.data_page_header_v2;
      const n = dp2.num_values;
      let pOff = 0;
      let reps = null;
      let defs = null;
      if (dp2.repetition_levels_byte_length > 0) {
        reps = readRleHybrid(pageRaw, pOff, pOff + dp2.repetition_levels_byte_length, repBW, n);
        pOff += dp2.repetition_levels_byte_length;
      }
      if (dp2.definition_levels_byte_length > 0) {
        defs = readRleHybrid(pageRaw, pOff, pOff + dp2.definition_levels_byte_length, defBW, n);
        pOff += dp2.definition_levels_byte_length;
      }
      const valRaw = pageRaw.subarray(pOff);
      const valBuf = dp2.is_compressed !== false && meta.codec !== 0
        ? decompress(valRaw, meta.codec, uncompLen - dp2.repetition_levels_byte_length - dp2.definition_levels_byte_length)
        : valRaw;

      const nonNull = n - (dp2.num_nulls || 0);
      const decoded = decodeEncodedValues(valBuf, 0, valBuf.length, dp2.encoding, leaf, dict, nonNull, asString);
      if (allReps) for (let i = 0; i < n; i++) allReps.push(reps ? reps[i] : 0);
      if (allDefs) for (let i = 0; i < n; i++) allDefs.push(defs ? defs[i] : leaf.maxDef);
      let vi = 0;
      for (let i = 0; i < n; i++) {
        allVals.push(defs && defs[i] !== leaf.maxDef ? null : decoded[vi++]);
      }
      valuesRead += n;
    }
  }

  return { values: allVals, defs: allDefs, reps: allReps };
}

function decodeEncodedValues(buf, offset, end, encoding, leaf, dict, nonNullCount, asString) {
  if (nonNullCount === 0) return [];
  if (encoding === 0) {
    return readPlainValues(buf, offset, leaf.type, nonNullCount, leaf.typeLength, asString).values;
  }
  if (encoding === 2 || encoding === 8) {
    const bw = buf[offset];
    const indices = readRleHybrid(buf, offset + 1, end, bw, nonNullCount);
    const out = new Array(nonNullCount);
    for (let i = 0; i < nonNullCount; i++) out[i] = dict[indices[i]];
    return out;
  }
  if (encoding === 3) {
    const bw = leaf.type === 0 ? 1 : 0;
    const rawVals = readRleHybrid(buf, offset + 4, end, bw, nonNullCount);
    const out = new Array(nonNullCount);
    for (let i = 0; i < nonNullCount; i++) out[i] = rawVals[i] === 1;
    return out;
  }
  if (encoding === 5) {
    return decodeDeltaBinaryPacked(buf, offset).values.slice(0, nonNullCount);
  }
  if (encoding === 6) {
    return decodeDeltaLengthByteArray(buf, offset, nonNullCount, asString);
  }
  if (encoding === 7) {
    return decodeDeltaByteArray(buf, offset, nonNullCount, asString);
  }
  if (encoding === 9) {
    return decodeByteStreamSplit(buf, offset, leaf.type, nonNullCount);
  }
  throw new Error(`Unsupported Parquet encoding ${encoding} on column ${leaf.path}`);
}

function groupByRow(colRes) {
  if (!colRes.reps) return colRes.values;
  const rows = [];
  let cur = null;
  for (let i = 0; i < colRes.values.length; i++) {
    if (colRes.reps[i] === 0) {
      cur = [];
      rows.push(cur);
    }
    if (colRes.values[i] !== null) cur.push(colRes.values[i]);
  }
  return rows;
}

// ---------------------------------------------------------------------------
// ISO / EWKB Geometry Decoder (Polygon & MultiPolygon -> GeoJSON)
// ---------------------------------------------------------------------------

const round6 = (v) => Math.round(v * 1e6) / 1e6;

export function decodeWkbGeometry(buf) {
  if (!buf || buf.length < 5) return null;
  let pos = 0;

  function readGeom() {
    const le = buf[pos++] === 1;
    const u32 = () => {
      const v = le ? buf.readUInt32LE(pos) : buf.readUInt32BE(pos);
      pos += 4;
      return v;
    };
    const f64 = () => {
      const v = le ? buf.readDoubleLE(pos) : buf.readDoubleBE(pos);
      pos += 8;
      return v;
    };

    let rawType = u32();
    let hasZ = false;
    let hasM = false;
    // EWKB flags
    if (rawType & 0x80000000) hasZ = true;
    if (rawType & 0x40000000) hasM = true;
    const hasSrid = (rawType & 0x20000000) !== 0;
    rawType = rawType & 0x1fffffff;
    if (hasSrid) pos += 4;
    // ISO WKB Z/M/ZM offsets
    if (rawType >= 3000) { hasZ = true; hasM = true; rawType -= 3000; }
    else if (rawType >= 2000) { hasM = true; rawType -= 2000; }
    else if (rawType >= 1000) { hasZ = true; rawType -= 1000; }
    const stride = (hasZ ? 8 : 0) + (hasM ? 8 : 0);

    if (rawType === 3) {
      // Polygon
      const numRings = u32();
      const rings = new Array(numRings);
      for (let r = 0; r < numRings; r++) {
        const numPts = u32();
        const ring = new Array(numPts);
        for (let p = 0; p < numPts; p++) {
          const x = round6(f64());
          const y = round6(f64());
          pos += stride;
          ring[p] = [x, y];
        }
        rings[r] = ring;
      }
      return { type: 'Polygon', coordinates: rings };
    }
    if (rawType === 6) {
      // MultiPolygon
      const numPolys = u32();
      const polys = new Array(numPolys);
      for (let i = 0; i < numPolys; i++) {
        const sub = readGeom();
        polys[i] = sub ? sub.coordinates : [];
      }
      return { type: 'MultiPolygon', coordinates: polys };
    }
    return null;
  }

  return readGeom();
}

// ---------------------------------------------------------------------------
// Public Entry Point
// ---------------------------------------------------------------------------

export async function readOvertureBuildingsFromParquet(url, bbox, log = console.log) {
  const { west, south, east, north } = bbox;
  const fileSize = await fetchFileSize(url);
  log(`[overture] Parquet size: ${(fileSize / 1e6).toFixed(1)} MB`);

  const tailLen = Math.min(fileSize, 65536);
  const tail = await fetchRange(url, fileSize - tailLen, fileSize - 1);
  if (tail.subarray(tail.length - 4).toString('ascii') !== 'PAR1') {
    throw new Error('Invalid Parquet file: missing trailing PAR1 magic');
  }
  const footerLen = tail.readUInt32LE(tail.length - 8);
  let footerBuf;
  if (footerLen + 8 <= tail.length) {
    footerBuf = tail.subarray(tail.length - 8 - footerLen, tail.length - 8);
  } else {
    footerBuf = await fetchRange(url, fileSize - 8 - footerLen, fileSize - 9);
  }

  const fileMeta = readFileMetaData(footerBuf);
  const leaves = buildSchemaLeaves(fileMeta.schema);

  const findLeaf = (...candidates) => {
    for (const c of candidates) {
      if (leaves.has(c)) return leaves.get(c);
    }
    for (const c of candidates) {
      const rx = c instanceof RegExp ? c : null;
      if (!rx) continue;
      for (const [k, v] of leaves.entries()) {
        if (rx.test(k)) return v;
      }
    }
    return null;
  };

  const bboxCols = {
    xmin: findLeaf('bbox.xmin', 'bbox.minx'),
    xmax: findLeaf('bbox.xmax', 'bbox.maxx'),
    ymin: findLeaf('bbox.ymin', 'bbox.miny'),
    ymax: findLeaf('bbox.ymax', 'bbox.maxy'),
  };
  if (!bboxCols.xmin || !bboxCols.xmax || !bboxCols.ymin || !bboxCols.ymax) {
    throw new Error('Parquet missing bbox.xmin/xmax/ymin/ymax columns');
  }

  const desiredCols = {
    id: { leaf: findLeaf('id'), asString: true },
    geometry: { leaf: findLeaf('geometry'), asString: false },
    height: { leaf: findLeaf('height'), asString: false },
    num_floors: { leaf: findLeaf('num_floors'), asString: false },
    roof_shape: { leaf: findLeaf('roof_shape'), asString: true },
    roof_color: { leaf: findLeaf('roof_color'), asString: true },
    facade_color: { leaf: findLeaf('facade_color'), asString: true },
    class: { leaf: findLeaf('class'), asString: true },
    subtype: { leaf: findLeaf('subtype'), asString: true },
    namePrimary: { leaf: findLeaf('names.primary'), asString: true },
    srcDataset: { leaf: findLeaf(/^sources\..*\.dataset$/), asString: true },
    srcRecordId: { leaf: findLeaf(/^sources\..*\.record_id$/), asString: true },
  };

  const chunkIndex = (rg, leaf) =>
    rg.columns.find((c) => c.meta_data?.path_in_schema?.join('.') === leaf.path);

  const features = [];
  let scannedGroups = 0;
  let candidateGroups = 0;
  let matchedGroups = 0;

  for (let gi = 0; gi < fileMeta.row_groups.length; gi++) {
    scannedGroups++;
    const rg = fileMeta.row_groups[gi];
    const cXmin = chunkIndex(rg, bboxCols.xmin);
    const cXmax = chunkIndex(rg, bboxCols.xmax);
    const cYmin = chunkIndex(rg, bboxCols.ymin);
    const cYmax = chunkIndex(rg, bboxCols.ymax);
    if (!cXmin || !cXmax || !cYmin || !cYmax) continue;

    const rgMinX = decodeStatValue(cXmin.meta_data.statistics?.min_value ?? cXmin.meta_data.statistics?.min, bboxCols.xmin.type);
    const rgMaxX = decodeStatValue(cXmax.meta_data.statistics?.max_value ?? cXmax.meta_data.statistics?.max, bboxCols.xmax.type);
    const rgMinY = decodeStatValue(cYmin.meta_data.statistics?.min_value ?? cYmin.meta_data.statistics?.min, bboxCols.ymin.type);
    const rgMaxY = decodeStatValue(cYmax.meta_data.statistics?.max_value ?? cYmax.meta_data.statistics?.max, bboxCols.ymax.type);

    if (
      (rgMaxX !== null && rgMaxX < west) ||
      (rgMinX !== null && rgMinX > east) ||
      (rgMaxY !== null && rgMaxY < south) ||
      (rgMinY !== null && rgMinY > north)
    ) {
      continue;
    }

    candidateGroups++;
    // Fetch bbox columns in parallel
    const [xminRes, xmaxRes, yminRes, ymaxRes] = await Promise.all([
      readColumnChunkValues(url, cXmin, bboxCols.xmin),
      readColumnChunkValues(url, cXmax, bboxCols.xmax),
      readColumnChunkValues(url, cYmin, bboxCols.ymin),
      readColumnChunkValues(url, cYmax, bboxCols.ymax),
    ]);

    const matchedRows = [];
    for (let r = 0; r < xminRes.values.length; r++) {
      const x0 = xminRes.values[r];
      const x1 = xmaxRes.values[r];
      const y0 = yminRes.values[r];
      const y1 = ymaxRes.values[r];
      if (x0 !== null && x1 !== null && y0 !== null && y1 !== null && x0 <= east && x1 >= west && y0 <= north && y1 >= south) {
        matchedRows.push(r);
      }
    }
    if (matchedRows.length === 0) continue;
    matchedGroups++;
    log(`[overture] Row group ${gi}/${fileMeta.row_groups.length}: ${matchedRows.length} matching rows (bbox [${rgMinX?.toFixed(3)},${rgMinY?.toFixed(3)}..${rgMaxX?.toFixed(3)},${rgMaxY?.toFixed(3)}])`);

    const colKeys = Object.keys(desiredCols).filter((k) => desiredCols[k].leaf && chunkIndex(rg, desiredCols[k].leaf));
    const colResults = await Promise.all(
      colKeys.map((k) => readColumnChunkValues(url, chunkIndex(rg, desiredCols[k].leaf), desiredCols[k].leaf, desiredCols[k].asString))
    );
    const colMap = {};
    for (let i = 0; i < colKeys.length; i++) {
      const k = colKeys[i];
      colMap[k] = groupByRow(colResults[i]);
    }

    for (const r of matchedRows) {
      const geomBuf = colMap.geometry?.[r];
      const geometry = geomBuf ? decodeWkbGeometry(geomBuf) : null;
      if (!geometry) continue;

      const datasets = colMap.srcDataset?.[r] || [];
      const recordIds = colMap.srcRecordId?.[r] || [];
      const sources = [];
      const sLen = Math.max(datasets.length, recordIds.length);
      for (let si = 0; si < sLen; si++) {
        sources.push({ dataset: datasets[si] || '', record_id: recordIds[si] || '' });
      }

      const props = {
        id: colMap.id?.[r] || '',
      };
      const namePrimary = colMap.namePrimary?.[r];
      if (namePrimary) props.names = { primary: namePrimary };
      const height = colMap.height?.[r];
      if (Number.isFinite(height)) props.height = +Number(height).toFixed(2);
      const numFloors = colMap.num_floors?.[r];
      if (Number.isFinite(numFloors)) props.num_floors = numFloors;
      const roofShape = colMap.roof_shape?.[r];
      if (roofShape) props.roof_shape = roofShape;
      const roofColor = colMap.roof_color?.[r];
      if (roofColor) props.roof_color = roofColor;
      const facadeColor = colMap.facade_color?.[r];
      if (facadeColor) props.facade_color = facadeColor;
      const cls = colMap.class?.[r];
      if (cls) props.class = cls;
      const subtype = colMap.subtype?.[r];
      if (subtype) props.subtype = subtype;
      if (sources.length) props.sources = sources;

      features.push({
        type: 'Feature',
        id: props.id || undefined,
        properties: props,
        geometry,
      });
    }
  }

  log(`[overture] Done: scanned=${scannedGroups} row groups, bbox-candidates=${candidateGroups}, matched=${matchedGroups}, features=${features.length}`);
  return {
    features,
    stats: { fileSize, totalRowGroups: fileMeta.row_groups.length, scannedGroups, candidateGroups, matchedGroups },
  };
}
