"""Build SVA boundary data from OCHA COD-AB Somalia v3 (via somali-administrative-map).

Usage:
    pip install shapely
    python data/build_data.py [path/to/somali-administrative-map/public/data]

Writes to apps/web/public/data/:
    regions.geojson     18 regions with SVA codes and names
    districts.geojson   91 districts with SVA codes; invalid geometries repaired
    abbreviations.json  the code table (rules: docs/ADMINISTRATIVE_BOUNDARIES.md)

Licence of the boundary data: CC BY-IGO — "Boundaries: OCHA / HDX".
"""
import json
import re
import sys
from pathlib import Path

from shapely.geometry import mapping, shape, Point
from shapely.validation import make_valid

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'somali-administrative-map' / 'public' / 'data'
OUT = ROOT / 'apps' / 'web' / 'public' / 'data'
DATA_VERSION = 'OCHA COD-AB Somalia v3 (2025-01-08)'

# Decision D17: Somali names for the four regions HDX publishes in English.
SOMALI_NAMES = {
    'Middle Juba': 'Jubbada Dhexe',
    'Lower Juba': 'Jubbada Hoose',
    'Middle Shabelle': 'Shabeellaha Dhexe',
    'Lower Shabelle': 'Shabeellaha Hoose',
}
VOWELS = set('AEIOU')


def words(name):
    return re.sub(r"\(.*?\)|'", '', name).upper().split()


def candidates(name, k):
    w = words(name)
    flat = ''.join(w)
    out = []
    if len(w) > 1:
        if k == 2:
            out.append(''.join(x[0] for x in w)[:2])
        else:
            out += [w[0][:2] + w[1][0], w[0][0] + w[1][:2]]
    cons = [c for c in flat[1:] if c not in VOWELS]
    if k == 2:
        out += [flat[0] + c for c in cons]
    else:
        out.append(flat[:3])
        out += [flat[0] + a + b for i, a in enumerate(cons) for b in cons[i + 1:]]
    return out


def pick(name, k, used):
    for c in candidates(name, k):
        if c not in used:
            used.add(c)
            return c
    raise ValueError(f'no free code for {name}')


def rounded(geom, nd=5):
    def r(c):
        return [r(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], nd), round(c[1], nd)]
    g = mapping(geom)
    return {'type': g['type'], 'coordinates': r(g['coordinates'])}


def polygonal(geom):
    """make_valid can return a GeometryCollection; keep only the polygon parts."""
    if geom.geom_type in ('Polygon', 'MultiPolygon'):
        return geom
    from shapely.geometry import MultiPolygon
    polys = []
    for g in getattr(geom, 'geoms', []):
        if g.geom_type == 'Polygon':
            polys.append(g)
        elif g.geom_type == 'MultiPolygon':
            polys.extend(g.geoms)
    return MultiPolygon(polys)


def main():
    a1 = json.loads((SRC / 'som_adm1.geojson').read_text(encoding='utf-8'))
    a2 = json.loads((SRC / 'som_adm2.geojson').read_text(encoding='utf-8'))

    used, regions = set(), {}
    for f in sorted(a1['features'], key=lambda f: f['properties']['pcode']):
        p = f['properties']
        name = SOMALI_NAMES.get(p['name'], p['name'])
        regions[p['pcode']] = {'pcode': p['pcode'], 'code': pick(name, 2, used), 'name': name, 'datasetName': p['name']}

    districts, repaired = [], []
    for rp in sorted(regions):
        used_d = set()
        fs = [f for f in a2['features'] if f['properties']['regionPcode'] == rp]
        fs.sort(key=lambda f: (f['properties']['pcode'] == 'Unspecified', f['properties']['pcode']))
        for f in fs:
            p = f['properties']
            pcode = 'SO22-UNSPEC' if p['pcode'] == 'Unspecified' else p['pcode']
            geom = shape(f['geometry'])
            if not geom.is_valid:
                geom = polygonal(make_valid(geom))
                repaired.append(p['name'])
            districts.append({
                'pcode': pcode, 'sourcePcode': p['pcode'], 'code': pick(p['name'], 3, used_d), 'name': p['name'],
                'regionPcode': rp, 'regionCode': regions[rp]['code'], 'regionName': regions[rp]['name'],
                'bbox': [round(x, 5) for x in geom.bounds], 'label': [p['labelLng'], p['labelLat']], 'geom': geom,
            })

    # Every district's label point must resolve to that district.
    for d in districts:
        hits = [o['pcode'] for o in districts if o['geom'].covers(Point(d['label']))]
        assert hits == [d['pcode']], (d['name'], hits)

    OUT.mkdir(parents=True, exist_ok=True)
    dist_fc = {'type': 'FeatureCollection', 'features': [{
        'type': 'Feature', 'id': i, 'geometry': rounded(d['geom']),
        'properties': {k: v for k, v in d.items() if k != 'geom'}} for i, d in enumerate(districts)]}
    reg_fc = {'type': 'FeatureCollection', 'features': []}
    for i, f in enumerate(sorted(a1['features'], key=lambda f: f['properties']['pcode'])):
        p, r = f['properties'], regions[f['properties']['pcode']]
        g = shape(f['geometry'])
        if not g.is_valid:
            g = polygonal(make_valid(g))
        reg_fc['features'].append({'type': 'Feature', 'id': i, 'geometry': rounded(g), 'properties': {
            **r, 'bbox': [round(x, 5) for x in g.bounds], 'label': [p['labelLng'], p['labelLat']]}})

    (OUT / 'districts.geojson').write_text(json.dumps(dist_fc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (OUT / 'regions.geojson').write_text(json.dumps(reg_fc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (OUT / 'abbreviations.json').write_text(json.dumps({
        'dataVersion': DATA_VERSION,
        'regions': list(regions.values()),
        'districts': [{k: d[k] for k in ('pcode', 'sourcePcode', 'code', 'name', 'regionPcode', 'regionCode')} for d in districts],
    }, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{len(regions)} regions, {len(districts)} districts; repaired: {", ".join(repaired) or "none"}')


if __name__ == '__main__':
    main()
