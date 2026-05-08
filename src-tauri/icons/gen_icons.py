import struct, os, zlib

icon_dir = os.path.dirname(os.path.abspath(__file__))

def create_png(width, height, filename):
    def chunk(chunk_type, data):
        c = chunk_type + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)

    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)

    raw = b''
    for y in range(height):
        raw += b'\x00'
        for x in range(width):
            raw += b'\x1e\x1e\x32'

    compressed = zlib.compress(raw)
    png = sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')

    path = os.path.join(icon_dir, filename)
    with open(path, 'wb') as f:
        f.write(png)
    print(f"Created {filename} ({len(png)} bytes)")

def create_ico(filename, png_data):
    header = struct.pack('<HHH', 0, 1, 1)
    entry = struct.pack('<BBBBHHII', 32, 32, 0, 0, 1, 32, len(png_data), 22)

    path = os.path.join(icon_dir, filename)
    with open(path, 'wb') as f:
        f.write(header)
        f.write(entry)
        f.write(png_data)
    print(f"Created {filename} ({len(header)+len(entry)+len(png_data)} bytes)")

create_png(32, 32, "32x32.png")
create_png(128, 128, "128x128.png")
create_png(256, 256, "256x256.png")

import shutil
shutil.copy(os.path.join(icon_dir, "128x128.png"), os.path.join(icon_dir, "128x128@2x.png"))

with open(os.path.join(icon_dir, "32x32.png"), "rb") as f:
    png32 = f.read()
create_ico("icon.ico", png32)

shutil.copy(os.path.join(icon_dir, "128x128.png"), os.path.join(icon_dir, "icon.icns"))

print("All icons generated!")
