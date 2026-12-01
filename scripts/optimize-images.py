#!/usr/bin/env python3
"""Generate verified derivatives; originals are read only. Requires Pillow==11.3.0."""
from pathlib import Path
from PIL import Image, ImageChops, features, __version__ as pillow_version
import argparse, hashlib, json, os, tempfile
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'generated/images'
MANIFEST = OUT / 'manifest.json'
VERSION = 'pillow-11.3.0-webp-method4-v1'
Image.MAX_IMAGE_PIXELS = None

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def target(source, size=None):
    rel = source.relative_to(ROOT)
    if size: return OUT / 'avatar' / str(size) / (source.stem + '.webp')
    return OUT / 'lossless' / rel.with_suffix('.webp')

def validate(source, dest, kind):
    with Image.open(source) as original, Image.open(dest) as decoded:
        if kind == 'avatar':
            assert decoded.width * original.height == decoded.height * original.width, source
            assert decoded.info.get('icc_profile', b'') == original.info.get('icc_profile', b''), source
            # RGB is intentionally Q95; transparency must retain the resized alpha exactly.
            ref = original.convert('RGBA'); ref.thumbnail(decoded.size, Image.Resampling.LANCZOS)
            assert ref.getchannel('A').tobytes() == decoded.convert('RGBA').getchannel('A').tobytes(), source
            return {'alphaExact': True, 'aspectRatioExact': True}
        assert original.size == decoded.size, source
        assert original.info.get('icc_profile', b'') == decoded.info.get('icc_profile', b''), source
        assert getattr(original, 'n_frames', 1) == getattr(decoded, 'n_frames', 1), source
        rgba_exact = True; durations = []
        for i in range(getattr(original, 'n_frames', 1)):
            original.seek(i); decoded.seek(i)
            a, b = original.convert('RGBA'), decoded.convert('RGBA')
            same = a.tobytes() == b.tobytes(); rgba_exact &= same
            assert a.getchannel('A').tobytes() == b.getchannel('A').tobytes(), source
            if kind == 'animation':
                assert original.info['duration'] == decoded.info['duration'], source
                durations.append(decoded.info['duration'])
                # Animated WebP may normalize hidden RGB at zero alpha. Every visible
                # channel is exact, which implies identical source-over on any backdrop.
                diff = ImageChops.difference(a, b)
                assert not any(diff.getchannel(c).getbbox() for c in ['A']), source
                for c in ['R', 'G', 'B']:
                    assert ImageChops.multiply(diff.getchannel(c), a.getchannel('A').point(lambda value: 255 if value else 0)).getbbox() is None, source
            else: assert same, source
        if kind == 'animation': assert original.info.get('loop', 0) == decoded.info.get('loop', 0), source
        return {'rgbaExact': rgba_exact, 'alphaExact': True, 'visiblePixelsExact': True, 'frames': getattr(decoded, 'n_frames', 1), 'durationsMs': durations}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Recheck hashes, pixels, animation and dimensions without writing')
    args = parser.parse_args()
    assert pillow_version == '11.3.0', 'Use scripts/images-requirements.txt for reproducible derivatives'
    assert features.check('webp'), 'Pillow must support WebP'
    previous = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {'entries': []}
    if args.check:
        for row in previous['entries']:
            source, dest = ROOT / row['source'], ROOT / row['output']
            assert sha(source) == row['sourceSha256'], f'Stale source: {source}'
            assert sha(dest) == row['outputSha256'], f'Changed derivative: {dest}'
            assert validate(source, dest, row['kind']) == row['verification'], source
        print(f"Verified {len(previous['entries'])} derivatives; source hashes and decoded pixels checked.")
        return
    old = {(x['source'], x.get('size')): x for x in previous['entries']}
    # Only local standalone illustrations. Main-art supplies puzzles; Live2D and
    # GLB textures live elsewhere and are deliberately outside this pipeline.
    sources = sorted(p for directory in ['Art', 'public/images', 'src'] for p in (ROOT / directory).rglob('*')
                     if p.suffix.lower() == '.png' and not p.relative_to(ROOT).as_posix().startswith(('Art/Main-art/', 'Art/avatar/', 'Art/telescope/yuta-live2d/')))
    tasks = [(p, None, 'animation' if p.relative_to(ROOT).as_posix() == 'Art/storybook/book-anime.PNG' else 'static') for p in sources]
    tasks += [(p, size, 'avatar') for p in sorted((ROOT / 'Art/avatar').iterdir()) if p.suffix.lower() in ['.jpg', '.jpeg', '.png', '.webp'] for size in [256, 768]]
    entries, skipped = [], []
    for source, size, kind in tasks:
        rel = source.relative_to(ROOT).as_posix(); digest = sha(source); dest = target(source, size)
        cached = old.get((rel, size))
        if cached and cached.get('encoder') == VERSION and cached['sourceSha256'] == digest and dest.exists() and sha(dest) == cached['outputSha256']:
            cached['adopt'] = kind != 'animation'
            if kind == 'animation': cached['reviewNote'] = 'Chromium animated WebP ignores this Display P3 profile; keep APNG until browser color equivalence is verified.'
            entries.append(cached); continue
        with Image.open(source) as original:
            if getattr(original, 'n_frames', 1) != 1 and kind != 'animation':
                skipped.append({'source': rel, 'reason': 'animated: requires dedicated review'}); continue
            if original.mode not in ['RGB', 'RGBA', 'P', 'L', 'LA', '1']:
                skipped.append({'source': rel, 'reason': 'high bit depth or unsupported mode: requires dedicated review'}); continue
            if original.getexif().get(274, 1) != 1:
                skipped.append({'source': rel, 'reason': 'EXIF orientation: requires dedicated review'}); continue
            pixels = original.convert('RGBA' if 'A' in original.getbands() or 'transparency' in original.info else 'RGB')
            opts = {'format': 'WEBP', 'method': 4, 'exact': True, 'icc_profile': original.info.get('icc_profile', b'')}
            if kind == 'avatar': pixels.thumbnail((size, size), Image.Resampling.LANCZOS); opts['quality'] = 95
            else: opts.update(lossless=True, quality=100)
            if kind == 'animation':
                frames, durations = [], []
                for i in range(original.n_frames):
                    original.seek(i); frames.append(original.convert('RGBA').copy()); durations.append(original.info['duration'])
                pixels = frames[0]
                opts.update(save_all=True, append_images=frames[1:], duration=durations, loop=original.info.get('loop', 0))
            dest.parent.mkdir(parents=True, exist_ok=True)
            # Never write to a source path; promote only verified smaller outputs.
            with tempfile.NamedTemporaryFile(suffix='.tmp', dir=dest.parent, delete=False) as temp: temp_path = Path(temp.name)
            try:
                pixels.save(temp_path, **opts)
                verification = validate(source, temp_path, kind)
                if temp_path.stat().st_size >= source.stat().st_size:
                    skipped.append({'source': rel, 'reason': 'no byte saving', 'originalBytes': source.stat().st_size, 'candidateBytes': temp_path.stat().st_size}); continue
                os.replace(temp_path, dest)
                row = {'source': rel, 'output': dest.relative_to(ROOT).as_posix(), 'kind': kind, 'size': size, 'encoder': VERSION,
                       'sourceSha256': digest, 'outputSha256': sha(dest), 'originalBytes': source.stat().st_size, 'bytes': dest.stat().st_size,
                       'width': pixels.width, 'height': pixels.height, 'verification': verification, 'adopt': kind != 'animation'}
                if kind == 'animation': row['reviewNote'] = 'Browser color/playback approval required; keep APNG.'
                entries.append(row); print(json.dumps({'source': rel, 'size': size, 'saved': row['originalBytes'] - row['bytes']}, ensure_ascii=False), flush=True)
            finally: temp_path.unlink(missing_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    # Remove only obsolete files managed by the previous derivative manifest.
    active_outputs = {row['output'] for row in entries}
    for row in previous['entries']:
        stale = (ROOT / row['output']).resolve()
        if row['output'] not in active_outputs and stale.is_relative_to(OUT.resolve()): stale.unlink(missing_ok=True)
    MANIFEST.write_text(json.dumps({'version': 1, 'encoder': VERSION, 'entries': entries, 'skipped': skipped}, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'accepted': len(entries), 'skipped': len(skipped), 'staticSavedBytes': sum(x['originalBytes']-x['bytes'] for x in entries if x['kind'] != 'avatar')}, ensure_ascii=False))

if __name__ == '__main__': main()
