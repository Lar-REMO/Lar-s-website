#!/usr/bin/env python3
"""Generate complete unicode-range WOFF2 faces, and verify outlines/metrics/shaping.
Requires fonttools[woff] and uharfbuzz. Original and full WOFF2 stay untouched.
"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.misc.xmlWriter import XMLWriter
import uharfbuzz as hb
import hashlib, json, io, unicodedata, argparse
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'Font/Ch-1/ChironSungHK-VariableFont_wght.ttf'
OUT=ROOT/'generated/fonts/chiron-slices'
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');parser.add_argument('--force',action='store_true');args=parser.parse_args()
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return TTFont(p,recalcTimestamp=False,recalcBBoxes=False)
original=load(SOURCE);cmap=original.getBestCmap();order=original.getGlyphOrder()
uvs={vs:rows for table in original['cmap'].tables if table.format==14 for vs,rows in table.uvsDict.items()}
# Combining marks and selectors accompany every face so grapheme clusters can
# be shaped within a single font. Keep all Hangul together for Jamo composition.
marks={cp for cp in cmap if unicodedata.category(chr(cp)).startswith('M')}|set(uvs)
def cjk(cp):return 0x3400<=cp<=0x9fff or 0xf900<=cp<=0xfaff or 0x20000<=cp<=0x3347f
def hangul(cp):return 0x1100<=cp<=0x11ff or 0x3130<=cp<=0x318f or 0xa960<=cp<=0xa97f or 0xac00<=cp<=0xd7ff
# First-stage prose forms one stable common CJK face; all other characters are
# still retained in numerical slices, including characters not used by the site.
texts=''.join((ROOT/p).read_text() for p in ['index.html','src/components/ComicIntro.jsx','src/components/storybookTextConfig.json'])
core={ord(c) for c in texts if ord(c) in cmap and cjk(ord(c))}
partition_core=set(core)
core |= {ord(c)for c in (ROOT/'src/dev/history/labels.js').read_text() if ord(c)in cmap and cjk(ord(c))}
remaining=sorted(cp for cp in cmap if cjk(cp) and cp not in partition_core)
groups=[('cjk-common',core)]+[(f'cjk-{i//512:03}',set(remaining[i:i+512])) for i in range(0,len(remaining),512)]
site=set()
for directory in ['src','content']:
 for path in (ROOT/directory).rglob('*'):
  if path.is_file() and path.suffix in ['.jsx','.js','.json','.md'] and '.test.' not in path.name:
   site |= {ord(c) for c in path.read_text() if ord(c) in cmap and cjk(ord(c))}
groups += [('cjk-site',site-core)]
groups+=[('hangul',{cp for cp in cmap if hangul(cp)}),('base',{cp for cp in cmap if not cjk(cp) and not hangul(cp)})]
orphans=set(order)-set(cmap.values())
def ranges(points):
 result=[]
 for cp in sorted(points):
  if result and cp==result[-1][1]+1:result[-1][1]=cp
  else:result.append([cp,cp])
 return ','.join('U+%X'%a+('-%X'%b if b!=a else '') for a,b in result)
def shape(data,text,weight,features=None,language='zh-Hant'):
 font=hb.Font(hb.Face(data));font.set_variations({'wght':weight});buf=hb.Buffer();buf.add_str(text);buf.guess_segment_properties();buf.language=language;hb.shape(font,buf,features)
 return [(g.codepoint,g.cluster,p.x_advance,p.y_advance,p.x_offset,p.y_offset)for g,p in zip(buf.glyph_infos,buf.glyph_positions)]
original_data=SOURCE.read_bytes();rows=[];covered=set();kept=set();uvs_seen={}
OUT.mkdir(parents=True,exist_ok=True)
for name,points in groups:
 points=points|marks;dest=OUT/(name+'.woff2')
 if not args.check and (args.force or not dest.exists() or set(load(dest).getBestCmap()) != (points & set(cmap))):
  font=load(SOURCE);options=subset.Options()
  options.retain_gids=True;options.glyph_names=True;options.notdef_outline=True;options.recommended_glyphs=True
  options.layout_features=['*'];options.name_IDs=['*'];options.name_languages=['*'];options.name_legacy=True
  options.legacy_cmap=True;options.symbol_cmap=True;options.drop_tables=[];options.prune_unicode_ranges=False;options.prune_codepage_ranges=False
  sub=subset.Subsetter(options=options);sub.populate(unicodes=points,glyphs=orphans if name=='base' else []);sub.subset(font)
  font.flavor='woff2';font.save(dest);font.close()
 font=load(dest);actual=font.getBestCmap();assert actual=={cp:g for cp,g in cmap.items()if cp in points},name
 covered.update(actual)
 for table in font['cmap'].tables:
  if table.format==14:
   for vs,items in table.uvsDict.items():uvs_seen.setdefault(vs,set()).update(items)
 assert {k:v for k,v in original['hhea'].__dict__.items()if k!='numberOfHMetrics'}=={k:v for k,v in font['hhea'].__dict__.items()if k!='numberOfHMetrics'},(name,'hhea metrics')
 x,y=original.getTableData('OS/2'),font.getTableData('OS/2')
 assert x[:64]+x[68:]==y[:64]+y[68:],(name,'OS/2 metrics; only cmap first/last indices may differ')
 def base_xml(f):
  stream=io.BytesIO();f['BASE'].toXML(XMLWriter(stream),f);return stream.getvalue()
 assert base_xml(original)==base_xml(font),(name,'BASE baseline values')
 for tag in ['fvar','avar','STAT','prep','gasp']:
  assert original.getTableData(tag)==font.getTableData(tag),(name,tag)
 # Every nonempty retained outline, its instructions and variable deltas must
 # survive exactly. Empty retain-GID placeholders are not counted as retained.
 for g in font.getGlyphOrder():
  glyph=font['glyf'][g]
  if g not in set(actual.values()) and not (name=='base' and g in orphans) and not glyph.numberOfContours and not glyph.isComposite():continue
  assert font.getGlyphID(g)==original.getGlyphID(g),(name,g,'gid')
  assert font['hmtx'][g]==original['hmtx'][g],(name,g,'hmtx')
  assert glyph.compile(font['glyf'])==original['glyf'][g].compile(original['glyf']),(name,g,'outline')
  assert str(font['gvar'].variations.get(g))==str(original['gvar'].variations.get(g)),(name,g,'variations')
  kept.add(g)
 font.flavor=None;raw=io.BytesIO();font.save(raw);data=raw.getvalue()
 tests=[''.join(chr(cp)for cp in sorted(actual)if cp not in marks)]
 tests+=[''.join(chr(cp)+chr(vs)for cp,_ in entries if cp in actual)for vs,entries in uvs.items()]
 if name=='base':tests+=['AV fi ffi A\u0301 e\u0308 か\u3099 カ\u309a']
 if name=='hangul':tests+=['\u1100\u1161\u11a8한글']
 for text in filter(None,tests):
  for w in [200,400,500,700,900]:
   for features in [None,{'vert':True,'vrt2':True}]:
    assert shape(original_data,text,w,features)==shape(data,text,w,features),(name,'shaping',w,features)
 # Check localized substitutions using every mapped character, too.
 for language in ['zh-Hans','ja','ko','en']:
  for w in [400,700]:
   assert shape(original_data,tests[0],w,language=language)==shape(data,tests[0],w,language=language),(name,'locale',language,w)
 row={'file':dest.relative_to(ROOT).as_posix(),'sha256':digest(dest),'bytes':dest.stat().st_size,'unicodeRange':ranges(set(actual)|set(uvs)),'codepoints':sorted(actual)}
 rows.append(row);print(name,row['bytes'],len(actual),flush=True);font.close()
assert covered==set(cmap),'Missing codepoints'
assert uvs_seen=={vs:set(items)for vs,items in uvs.items()},'Missing variation sequence'
# Check retained glyph union; whitespace and blank glyphs are covered by cmap.
assert set(order)<=kept|set(cmap.values()),'Lost unencoded glyphs'
manifest={'source':SOURCE.relative_to(ROOT).as_posix(),'sourceSha256':digest(SOURCE),'codepoints':len(cmap),'originalGlyphs':len(order),'complete':True,'verified':{'outlines':True,'metrics':True,'variableDeltas':True,'shapingWeights':[200,400,500,700,900],'variationSequences':True},'faces':rows}
css='/* Generated by scripts/prepare-font-slices.py; all original characters retained. */\n'+'\n'.join("@font-face { font-family: 'Chiron Sung'; src: url('./%s') format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: %s; }"%(Path(r['file']).name,r['unicodeRange'])for r in [r for r in rows if not r['file'].endswith(('/cjk-common.woff2','/cjk-site.woff2'))]+[next(r for r in rows if r['file'].endswith('/cjk-site.woff2')),rows[0]])+'\n'
manifest['cssSha256']=hashlib.sha256(css.encode()).hexdigest()
if args.check:
 assert json.loads((OUT/'manifest.json').read_text())==manifest
 assert (OUT/'fonts.css').read_text()==css
else:
 (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');(OUT/'fonts.css').write_text(css)
print('Verified complete coverage, outlines, metrics, variations and shaping',flush=True)
