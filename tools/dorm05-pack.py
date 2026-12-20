"""Extract the supplied room GLB into offline batches. Requires NumPy.
python tools/dorm05-pack.py <source.glb> [destination.pack.gz]
Geometry and original textures only. No camera, filesystem paths or GLB extras.
"""
import gzip
import json
import struct
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np


def partition(zone, label, xyz):
    """Bit masks: 1 = low bed, 2 = twin loft, 4 = four lofts."""
    name = label.split('.')[0]
    if zone.startswith('Entry · 01') and name in {
        '宿舍门', '锁屏', '锁轴', '手柄', '电子锁', '反锁旋钮', '门挡', '密封'
    }:
        return 'entry', 7
    if zone.startswith('Entry · 02') and name in {
        '侧锁片', '卫浴门扇', '圆锁盘', '执手', '锁舌'
    }:
        return 'bath', 7
    if zone.startswith('Balcony · 推拉门') and (
        name in {'内槽', '十字螺钉', '嵌拉手', '新年窗花'} or
        name in {'横压条', '移门玻璃', '竖压条', '门扇横料', '门扇立料'}
        and xyz[2] > -7.37
    ):
        return 'slide', 7
    if zone.startswith('Bedding 3'):
        return 'quilt', 7
    if zone.startswith('Desk2'):
        return 'fixed', 7
    if zone.startswith(('Desk', 'Canopy', 'Frame', 'Steps', 'Upper', 'Bedding')):
        return 'fixed', 6 if xyz[0] < 0 else 4
    return 'fixed', 7


def rotation(q):
    x, y, z, w = q
    return np.array([
        [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
        [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
        [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)],
    ])


def repack(source, output):
    data = source.read_bytes()
    assert data[:4] == b'glTF'
    end = 20 + struct.unpack_from('<I', data, 12)[0]
    glb = json.loads(data[20:end])
    payload = memoryview(data)[end+8:]

    def view(index):
        v = glb['bufferViews'][index]
        assert 'byteStride' not in v
        start = v.get('byteOffset', 0)
        return payload[start:start+v['byteLength']]

    def array(index):
        a = glb['accessors'][index]
        size = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        kind = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
        return np.frombuffer(view(a['bufferView']), kind, a['count']*size,
                             a.get('byteOffset', 0)).reshape(-1, size)

    groups = defaultdict(list)
    for node in glb['nodes']:
        assert 'matrix' not in node and 'scale' not in node
        if 'mesh' not in node:
            assert 'children' not in node or not ('translation' in node or 'rotation' in node)
            continue
        # Original interior view used a solid dark seal over the corridor side.
        if node['name'] == '密封':
            continue
        mesh = glb['meshes'][node['mesh']]
        for part in mesh['primitives']:
            assert part.get('mode', 4) == 4
            attr = part['attributes']
            rot = rotation(node.get('rotation', (0, 0, 0, 1)))
            pos = array(attr['POSITION']) @ rot.T + node.get('translation', (0, 0, 0))
            normal = array(attr['NORMAL']) @ rot.T
            index = array(part['indices']).ravel().astype('i4')
            key, mask = partition(node['extras']['zone'], node['name'], pos.mean(axis=0))
            material = glb['materials'][part['material']]
            pbr = material['pbrMetallicRoughness']
            image = -1
            uv = None
            if 'baseColorTexture' in pbr:
                image = glb['textures'][pbr['baseColorTexture']['index']]['source']
                uv = array(attr['TEXCOORD_0'])
            rgb = pbr.get('baseColorFactor', [1]*4)
            emissive = material.get('emissiveFactor', [0]*3)
            color = rgb[:3] if not max(emissive) else emissive
            bits = [*np.power(color, 1/2.2), float(max(emissive))]
            channels = np.broadcast_to(np.minimum(1, bits), (len(pos), 4))
            groups[(key, mask, image, rgb[3])].append((pos, normal, channels, uv, index))

    chunks = []
    offset = 0

    def append(b):
        nonlocal offset
        p = offset
        chunks.append(b)
        pad = -len(b) % 4
        chunks.append(bytes(pad))
        offset += len(b) + pad
        return p

    images, parts = [], []
    for image in glb['images']:
        b = view(image['bufferView'])
        images.append((append(b), len(b), image['mimeType']))

    for (key, mask, image, alpha), values in groups.items():
        pos, normal, channels, uv, index = zip(*values)
        start = np.cumsum([0]+[len(p) for p in pos[:-1]])
        indices = np.concatenate([i+base for i, base in zip(index, start)])
        pos = np.concatenate(pos)
        # Positions to 0.2 mm. Z uses an offset to preserve the full balcony.
        packed = np.rint((pos + [0, 0, 4.25]) * 5000)
        assert np.abs(packed).max() <= 32767
        off = append(packed.astype('<i2').tobytes())
        append(np.rint(np.concatenate(normal)*127).astype('i1').tobytes())
        append(np.rint(np.concatenate(channels)*255).astype('u1').tobytes())
        if image >= 0:
            append(np.concatenate(uv).astype('<f4').tobytes())
        append(indices.astype('<u4' if len(pos) > 65535 else '<u2').tobytes())
        parts.append((key, mask, image, alpha, off, len(pos), len(indices)))
    assert {p[0] for p in parts} == {'fixed', 'entry', 'bath', 'slide', 'quilt'}
    meta = json.dumps(dict(parts=parts, images=images), separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    packet = b'NYR1' + struct.pack('<I', len(meta)) + meta + b''.join(chunks)
    output.parent.mkdir(exist_ok=True, parents=True)
    output.write_bytes(gzip.compress(packet, compresslevel=7, mtime=0))
    print(f'{len(parts)} batches, {sum(p[-1] for p in parts)//3} triangles, '
          f'{len(images)} textures, {output.stat().st_size} bytes')


if __name__ == '__main__':
    repack(Path(sys.argv[1]), Path(sys.argv[2] if len(sys.argv) > 2 else 'cache/dorm05.pack.gz'))
