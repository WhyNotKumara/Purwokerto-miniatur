"""
Extract a deterministic bare-earth elevation grid from an official EU Copernicus
DEM GLO-30 Cloud-Optimized GeoTIFF (float32, tiled, DEFLATE, optional predictor=3)
using pure Python stdlib + numpy (zero GDAL/rasterio dependency).

Usage:
    python scripts/extract-copernicus-dem.py <input.tif> <out.json> <minLon> <maxLon> <minLat> <maxLat> <gw> <gh>
"""
import json
import struct
import sys
import zlib
from datetime import datetime, timezone

import numpy as np


def parse_ifd(data, offset, endian):
    (num_entries,) = struct.unpack_from(endian + 'H', data, offset)
    tags = {}
    pos = offset + 2
    type_sizes = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8}
    type_fmts = {1: 'B', 3: 'H', 4: 'I', 6: 'b', 8: 'h', 9: 'i', 11: 'f', 12: 'd'}
    for _ in range(num_entries):
        tag, typ, count, val_raw = struct.unpack_from(endian + 'HHII', data, pos)
        pos += 12
        sz = type_sizes.get(typ, 1) * count
        if typ == 2:
            raw = struct.pack(endian + 'I', val_raw) if sz <= 4 else data[val_raw:val_raw + sz]
            tags[tag] = raw[:count].rstrip(b'\x00').decode('ascii', 'ignore')
        elif typ in type_fmts:
            fmt = endian + type_fmts[typ] * count
            if sz <= 4:
                raw_bytes = data[pos - 4:pos]
                tags[tag] = list(struct.unpack_from(fmt, raw_bytes, 0))
            else:
                tags[tag] = list(struct.unpack_from(fmt, data, val_raw))
        else:
            tags[tag] = val_raw
    (next_ifd,) = struct.unpack_from(endian + 'I', data, pos)
    return tags, next_ifd


def unpredict_fp32(buf, width, height):
    """Reverse TIFF predictor=3 (floating-point byte-shuffled horizontal differencing)."""
    arr = np.frombuffer(buf, dtype=np.uint8).reshape((height, width * 4)).copy()
    # Horizontal byte differencing per row
    np.cumsum(arr, axis=1, dtype=np.uint8, out=arr)
    # Unshuffle 4 byte planes back into little-endian float32 (stored MSB-first per TIFF spec)
    out = np.empty((height, width, 4), dtype=np.uint8)
    for b in range(4):
        out[:, :, 3 - b] = arr[:, b * width:(b + 1) * width]
    return np.frombuffer(out.tobytes(), dtype='<f4').reshape((height, width))


def main():
    tif_path = sys.argv[1]
    out_path = sys.argv[2]
    min_lon = float(sys.argv[3])
    max_lon = float(sys.argv[4])
    min_lat = float(sys.argv[5])
    max_lat = float(sys.argv[6])
    gw = int(sys.argv[7])
    gh = int(sys.argv[8])

    with open(tif_path, 'rb') as f:
        data = f.read()

    byte_order = data[:2]
    if byte_order == b'II':
        endian = '<'
    elif byte_order == b'MM':
        endian = '>'
    else:
        raise ValueError(f'Not a valid TIFF file: {byte_order!r}')

    magic, ifd_offset = struct.unpack_from(endian + 'HI', data, 2)
    if magic != 42:
        raise ValueError(f'Unsupported TIFF magic (expected 42, got {magic})')

    tags, _ = parse_ifd(data, ifd_offset, endian)
    img_w = tags[256][0]
    img_h = tags[257][0]
    bits = tags[258][0]
    comp = tags[259][0]
    predictor = tags.get(317, [1])[0]
    sample_fmt = tags.get(339, [1])[0]
    scale = tags[33550]  # [sx, sy, sz]
    tie = tags[33922]    # [i, j, k, lon0, lat0, z0]

    lon_origin = tie[3] - tie[0] * scale[0]
    lat_origin = tie[4] + tie[1] * scale[1]
    sx, sy = scale[0], scale[1]

    print(f'[dem-py] GeoTIFF {img_w}x{img_h}, bits={bits}, fmt={sample_fmt}, comp={comp}, pred={predictor}')
    print(f'[dem-py] Origin=({lon_origin:.6f}, {lat_origin:.6f}), scale=({sx:.8f}, {sy:.8f})')

    is_tiled = 322 in tags and 323 in tags
    tile_cache = {}

    if is_tiled:
        tw = tags[322][0]
        th = tags[323][0]
        offsets = tags[324]
        byte_counts = tags[325]
        tiles_across = (img_w + tw - 1) // tw

        def decode_tile(tx, ty):
            key = (tx, ty)
            if key in tile_cache:
                return tile_cache[key]
            idx = ty * tiles_across + tx
            raw = data[offsets[idx]:offsets[idx] + byte_counts[idx]]
            if comp == 8:
                raw = zlib.decompress(raw)
            elif comp != 1:
                raise ValueError(f'Unsupported compression: {comp}')
            if predictor == 3 and bits == 32 and sample_fmt == 3:
                arr = unpredict_fp32(raw, tw, th)
            elif bits == 32 and sample_fmt == 3:
                arr = np.frombuffer(raw, dtype=endian + 'f4').reshape((th, tw))
            else:
                raise ValueError(f'Unsupported pixel format: bits={bits}, sample_fmt={sample_fmt}, pred={predictor}')
            tile_cache[key] = arr
            return arr

        def read_px(px, py):
            px = max(0, min(img_w - 1, px))
            py = max(0, min(img_h - 1, py))
            tx, ox = divmod(px, tw)
            ty, oy = divmod(py, th)
            return float(decode_tile(tx, ty)[oy, ox])
    else:
        rows_per_strip = tags.get(278, [img_h])[0]
        offsets = tags[273]
        byte_counts = tags[279]

        def decode_strip(sidx):
            if sidx in tile_cache:
                return tile_cache[sidx]
            raw = data[offsets[sidx]:offsets[sidx] + byte_counts[sidx]]
            if comp == 8:
                raw = zlib.decompress(raw)
            elif comp != 1:
                raise ValueError(f'Unsupported compression: {comp}')
            sh = min(rows_per_strip, img_h - sidx * rows_per_strip)
            if predictor == 3 and bits == 32 and sample_fmt == 3:
                arr = unpredict_fp32(raw, img_w, sh)
            else:
                arr = np.frombuffer(raw, dtype=endian + 'f4').reshape((sh, img_w))
            tile_cache[sidx] = arr
            return arr

        def read_px(px, py):
            px = max(0, min(img_w - 1, px))
            py = max(0, min(img_h - 1, py))
            sidx, oy = divmod(py, rows_per_strip)
            return float(decode_strip(sidx)[oy, px])

    # Sample bilinearly from North (max_lat, j=0) to South (min_lat, j=gh-1)
    elevations = []
    min_ele = float('inf')
    max_ele = float('-inf')
    max_point = None

    for j in range(gh):
        lat = max_lat - ((max_lat - min_lat) * j) / (gh - 1)
        fy_pos = (lat_origin - lat) / sy
        y0 = int(np.floor(fy_pos))
        y1 = y0 + 1
        fy = fy_pos - y0
        for i in range(gw):
            lon = min_lon + ((max_lon - min_lon) * i) / (gw - 1)
            fx_pos = (lon - lon_origin) / sx
            x0 = int(np.floor(fx_pos))
            x1 = x0 + 1
            fx = fx_pos - x0

            e00 = read_px(x0, y0)
            e10 = read_px(x1, y0)
            e01 = read_px(x0, y1)
            e11 = read_px(x1, y1)
            val = (e00 * (1 - fx) + e10 * fx) * (1 - fy) + (e01 * (1 - fx) + e11 * fx) * fy
            if not np.isfinite(val):
                val = 0.0
            val = round(val, 2)
            elevations.append(val)
            if val < min_ele:
                min_ele = val
            if val > max_ele:
                max_ele = val
                max_point = {'lon': round(lon, 5), 'lat': round(lat, 5), 'elevationM': val}

    # Verify true summit peak at max resolution in the northern quadrant too
    px_min = max(0, int((min_lon - lon_origin) / sx))
    px_max = min(img_w - 1, int((max_lon - lon_origin) / sx))
    py_min = max(0, int((lat_origin - max_lat) / sy))
    py_max = min(img_h - 1, int((lat_origin - min_lat) / sy))
    peak30 = -1e9
    peak30_ll = None
    for py in range(py_min, py_min + (py_max - py_min) // 3, 1):
        for px in range(px_min, px_max, 1):
            v = read_px(px, py)
            if v > peak30:
                peak30 = v
                peak30_ll = (round(lon_origin + px * sx, 5), round(lat_origin - py * sy, 5))

    payload = {
        'source': 'Copernicus DEM GLO-30 (30m) — European Union Copernicus / AWS Open Data',
        'attribution': '© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA',
        'downloadedAt': datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
        'grid': {'width': gw, 'height': gh, 'rowOrder': 'north-to-south', 'colOrder': 'west-to-east'},
        'bounds': {'minLon': min_lon, 'maxLon': max_lon, 'minLat': min_lat, 'maxLat': max_lat},
        'stats': {
            'minElevationM': round(min_ele, 2),
            'maxElevationM': round(max_ele, 2),
            'maxPoint': max_point,
            'fullRes30mPeakM': round(peak30, 2),
            'fullRes30mPeakLonLat': peak30_ll,
        },
        'elevations': elevations,
    }

    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(payload, f)

    print(f'[dem-py] Extracted {gw}x{gh} ({len(elevations)} samples): {min_ele:.1f}m .. {max_ele:.1f}m (30m true peak={peak30:.1f}m at {peak30_ll})')


if __name__ == '__main__':
    main()
