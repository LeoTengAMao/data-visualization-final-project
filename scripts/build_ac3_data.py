"""Build the compact AC3 (team type analyzer) data file.

Reads the shared PokéAPI bundle (data/generated/pokemon-data.js) and writes
data/generated/ac3-data.js, which pages/ac3/index.html loads offline.

Usage (from the project root):
    python scripts/build_ac3_data.py

Version: Gen 8 Pokémon Sword / Shield (version_group "sword-shield").
- Roster   = every pokemon_id with at least one Sword/Shield learnset row
             (the same legality filter AC9 uses), so DLC Pokémon and regional
             forms are included, and Pokémon not in Sword/Shield are excluded.
- Types    = current pokemon_types. pokemon_types_past only lists changes that
             ended in Gen 5 or earlier, so current types are correct for Gen 8.
- Type chart = current type_efficacy. The chart has not changed since Gen 6,
             so it is the Gen 8 chart. The Stellar type (Gen 9) is excluded.
"""
import csv
import io
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'data' / 'generated' / 'pokemon-data.js'
DEST = ROOT / 'data' / 'generated' / 'ac3-data.js'
ZH = 4  # local_language_id for Traditional Chinese
STAT_ORDER = [1, 2, 3, 4, 5, 6]  # hp, atk, def, spa, spd, spe


def parse_bundle(path):
    raw = path.read_text(encoding='utf-8-sig')
    prefix = 'window.VisualDexData = '
    if not raw.startswith(prefix):
        raise ValueError(f'{path}: not a VisualDex PokéAPI data bundle')
    payload = raw[len(prefix):].strip().rstrip(';')
    return json.loads(payload)


def rows(tables, name):
    return csv.DictReader(io.StringIO(tables[name]))


def build():
    bundle = parse_bundle(SOURCE)
    t = bundle['tables']

    vg = next(int(r['id']) for r in rows(t, 'version_groups') if r['identifier'] == 'sword-shield')

    # 18 battle types (ids 1-18); excludes stellar (19) and unknown (10001).
    type_rows = [r for r in rows(t, 'types') if 1 <= int(r['id']) <= 18]
    type_ids = [int(r['id']) for r in type_rows]
    idx = {tid: i for i, tid in enumerate(type_ids)}
    zh_type = {int(r['type_id']): r['name'] for r in rows(t, 'type_names') if int(r['local_language_id']) == ZH}
    types = [{'id': int(r['id']), 'key': r['identifier'], 'zh': zh_type.get(int(r['id']), r['identifier'])} for r in type_rows]

    # chart[attack][defend] = multiplier
    chart = [[1.0] * 18 for _ in range(18)]
    for r in rows(t, 'type_efficacy'):
        a, d = int(r['damage_type_id']), int(r['target_type_id'])
        if a in idx and d in idx:
            chart[idx[a]][idx[d]] = int(r['damage_factor']) / 100

    legal = set()
    for r in rows(t, 'pokemon_moves'):
        if int(r['version_group_id']) == vg:
            legal.add(int(r['pokemon_id']))

    pokemon = {int(r['id']): r for r in rows(t, 'pokemon')}
    species = {int(r['id']): r for r in rows(t, 'pokemon_species')}
    has_child = {int(r['evolves_from_species_id']) for r in species.values() if r['evolves_from_species_id']}
    zh_species = {int(r['pokemon_species_id']): r['name'] for r in rows(t, 'pokemon_species_names') if int(r['local_language_id']) == ZH}

    default_form = {}
    for r in rows(t, 'pokemon_forms'):
        if r['is_default'] == '1':
            default_form[int(r['pokemon_id'])] = r
    zh_form = {int(r['pokemon_form_id']): r['form_name'] for r in rows(t, 'pokemon_form_names') if int(r['local_language_id']) == ZH and r['form_name']}

    ptypes = {}
    for r in rows(t, 'pokemon_types'):
        ptypes.setdefault(int(r['pokemon_id']), []).append((int(r['slot']), int(r['type_id'])))

    stats = {}
    for r in rows(t, 'pokemon_stats'):
        stats.setdefault(int(r['pokemon_id']), {})[int(r['stat_id'])] = int(r['base_stat'])

    roster = []
    for pid in sorted(legal):
        p = pokemon.get(pid)
        if not p:
            continue
        sid = int(p['species_id'])
        sp = species[sid]
        form = default_form.get(pid)
        name = zh_species.get(sid, p['identifier'])
        if pid > 10000 and form is not None:
            suffix = zh_form.get(int(form['id'])) or form['form_identifier']
            # Some Chinese form names already contain the species name (e.g. 清洗洛托姆).
            name = suffix if name in suffix else f'{name}（{suffix}）'
        tlist = [idx[tid] for _, tid in sorted(ptypes.get(pid, [])) if tid in idx]
        st = stats.get(pid, {})
        roster.append({
            'id': pid,
            'species': sid,
            'zh': name,
            'en': p['identifier'],
            't': tlist,
            'stats': [st.get(s, 0) for s in STAT_ORDER],
            'final': 0 if sid in has_child else 1,
            'legend': 1 if sp['is_legendary'] == '1' or sp['is_mythical'] == '1' else 0,
            'battleOnly': 1 if form is not None and form['is_battle_only'] == '1' else 0,
        })

    out = {
        'meta': {
            'versionGroup': 'sword-shield',
            'generation': 8,
            'revision': bundle.get('revision'),
            'generatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'),
            'pokemon': len(roster),
            'note': 'Gen 8 Sword/Shield roster (learnset filter). Abilities such as Levitate are not modeled.',
        },
        'types': types,
        'chart': chart,
        'roster': roster,
    }
    DEST.write_text('window.AC3_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f'Generated {DEST.relative_to(ROOT)} ({DEST.stat().st_size:,} bytes): {len(roster)} Pokémon/forms, Gen 8 sword-shield')


if __name__ == '__main__':
    build()
