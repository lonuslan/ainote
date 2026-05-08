import struct, os, zlib, math

icon_dir = os.path.dirname(os.path.abspath(__file__))

def create_png(width, height, filename):
    def chunk(ct, data):
        c = ct + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)

    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)

    raw = b''
    cx, cy = width / 2, height / 2
    r = min(width, height) * 0.42

    for y in range(height):
        raw += b'\x00'
        for x in range(width):
            # Gradient background: dark blue to purple
            t = y / height
            r_bg = int(20 + 10 * t)
            g_bg = int(20 + 5 * t)
            b_bg = int(60 + 30 * t)

            # Draw circle
            dx = (x - cx) / r
            dy = (y - cy) / r
            dist = math.sqrt(dx * dx + dy * dy)

            if dist < 0.92:
                # Inside circle: gradient fill
                angle = math.atan2(dy, dx)
                f = (dist / 0.92) * 0.4 + 0.1
                r_c = int(80 + 100 * (1 + math.sin(angle)) / 2)
                g_c = int(60 + 80 * (1 + math.cos(angle + 1)) / 2)
                b_c = int(180 + 75 * (1 + math.sin(angle * 2)) / 2)
                r_out = int(r_bg + (r_c - r_bg) * (1 - f))
                g_out = int(g_bg + (g_c - g_bg) * (1 - f))
                b_out = int(b_bg + (b_c - b_bg) * (1 - f))
            elif dist < 1.02:
                # Border ring
                r_out, g_out, b_out = 100, 180, 255
            else:
                r_out, g_out, b_out = r_bg, g_bg, b_bg

            raw += bytes([min(255, max(0, r_out)), min(255, max(0, g_out)), min(255, max(0, b_out))])

    compressed = zlib.compress(raw)
    png = sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')

    path = os.path.join(icon_dir, filename)
    with open(path, 'wb') as f:
        f.write(png)
    print(f"Created {filename} ({len(png)} bytes)")

def create_ico(filename, png_data):
    header = struct.pack('<HHH', 0, 1, 1)
    entry = struct.pack('<BBBBHHII', 32, 32, 0, 0, 1, 24, len(png_data), 22)
    path = os.path.join(icon_dir, filename)
    with open(path, 'wb') as f:
        f.write(header + entry + png_data)
    print(f"Created {filename}")

create_png(32, 32, "32x32.png")
create_png(128, 128, "128x128.png")
create_png(256, 256, "256x256.png")

import shutil
shutil.copy(os.path.join(icon_dir, "128x128.png"), os.path.join(icon_dir, "128x128@2x.png"))

with open(os.path.join(icon_dir, "32x32.png"), "rb") as f:
    create_ico("icon.ico", f.read())

shutil.copy(os.path.join(icon_dir, "128x128.png"), os.path.join(icon_dir, "icon.icns"))
print("All AiNote icons generated!")
