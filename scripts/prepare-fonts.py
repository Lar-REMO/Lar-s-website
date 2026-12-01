#!/usr/bin/env python3
"""Full-font WOFF2 conversion; never subsets. Requires fonttools[woff]."""
from pathlib import Path
from fontTools.ttLib import TTFont
import hashlib,json,argparse
ROOT=Path(__file__).resolve().parents[1]
SOURCES=['Font/Ch-1/ChironSungHK-VariableFont_wght.ttf','Font/En-1/PlayfairDisplay-VariableFont_wght.ttf','Font/En-1/PlayfairDisplay-Italic-VariableFont_wght.ttf','Font/En-2/JuliusSansOne-Regular.ttf']
OUT=ROOT/'generated/fonts';OUT.mkdir(parents=True,exist_ok=True)
def hash(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def verify(a,b):
    original=TTFont(a,recalcTimestamp=False,recalcBBoxes=False);converted=TTFont(b,recalcTimestamp=False,recalcBBoxes=False)
    assert set(original.keys())==set(converted.keys()),a
    assert original.getGlyphOrder()==converted.getGlyphOrder(),a
    assert original.getBestCmap()==converted.getBestCmap(),a
    tables={}
    for tag in original.keys():
        if tag=='GlyphOrder':continue
        x,y=original.getTableData(tag),converted.getTableData(tag)
        if tag=='head':
            # WOFF2 mandates the lossless-font-transform bit; it does not affect
            # glyphs, metrics or layout. Checksums necessarily change as well.
            assert (original['head'].flags ^ converted['head'].flags) in [0, 1 << 11]
            x=x[:8]+b'\0'*4+x[12:16]+(original['head'].flags & ~(1<<11)).to_bytes(2,'big')+x[18:]
            y=y[:8]+b'\0'*4+y[12:16]+(converted['head'].flags & ~(1<<11)).to_bytes(2,'big')+y[18:]
        tables[tag]=x==y
    assert all(tables.values()),(a,[k for k,v in tables.items()if not v])
    axes=[{'tag':x.axisTag,'min':x.minValue,'default':x.defaultValue,'max':x.maxValue}for x in original['fvar'].axes]if'fvar'in original else[]
    result={'glyphs':len(original.getGlyphOrder()),'codepoints':len(original.getBestCmap()),'axes':axes,'allTablesEqual':True,'tables':tables}
    original.close();converted.close();return result
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');args=parser.parse_args();rows=[]
for source in SOURCES:
    src=ROOT/source;dest=OUT/(src.stem+'.woff2')
    if not args.check:
        valid=False
        if dest.exists():
            try: verify(src,dest);valid=True
            except Exception: pass
        if not valid:
            font=TTFont(src,recalcTimestamp=False,recalcBBoxes=False);font.flavor='woff2';font.save(dest);font.close()
    verification=verify(src,dest)
    row={'source':source,'output':dest.relative_to(ROOT).as_posix(),'sourceBytes':src.stat().st_size,'bytes':dest.stat().st_size,'sourceSha256':hash(src),'sha256':hash(dest),'verification':verification};rows.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
if not args.check:(OUT/'manifest.json').write_text(json.dumps({'subset':False,'fonts':rows},ensure_ascii=False,indent=2)+'\n')
