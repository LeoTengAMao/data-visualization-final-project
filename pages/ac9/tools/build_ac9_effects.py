#!/usr/bin/env python3
"""Build AC9's offline Sword/Shield effect labels from the existing PokéAPI snapshot.

Pass a folder containing ability_names.csv, ability_prose.csv and ability_flavor_text.csv
from the same PokéAPI revision (these three tables are not in the shared bundle).
Only the AC9 output is written. No shared files are changed.
"""
import argparse
import csv
import io
import json
import re
from pathlib import Path


def identifier(s):
    return re.sub('[^a-z0-9]', '', s.lower())


def clean(s):
    return ' '.join((s or '').split())


def rows(text):
    return list(csv.DictReader(io.StringIO(text))) if text else []


def choose_text(flavor, prose, key, version_group):
    zh, en, summary = {}, {}, {}
    for r in flavor:
        if r['version_group_id'] != version_group:
            continue
        if r['language_id'] == '4':
            zh[r[key]] = clean(r['flavor_text'])
        elif r['language_id'] == '9':
            en[r[key]] = clean(r['flavor_text'])
    for r in prose:
        if r['local_language_id'] == '9':
            summary[r[key]] = clean(r.get('short_effect'))
    return zh, en, summary


def build(project, source):
    raw = (project/'data/generated/pokemon-data.js').read_text(encoding='utf-8-sig')
    bundle = json.loads(raw.removeprefix('window.VisualDexData = ').strip().removesuffix(';'))
    tables = bundle['tables']
    vg = next(r['id'] for r in rows(tables['version_groups']) if r['identifier'] == 'sword-shield')
    def table(name):
        return rows(tables[name]) if name in tables else rows((source/(name+'.csv')).read_text(encoding='utf-8-sig'))
    abilities = table('abilities')
    names = {r['ability_id']: r['name'] for r in table('ability_names') if r['local_language_id'] == '4'}
    zh, en, short = choose_text(table('ability_flavor_text'), table('ability_prose'), 'ability_id', vg)
    ability_meta = {}
    for a in abilities:
        if int(a['generation_id']) > 8:
            continue
        i = a['id']
        entry = {'name': names.get(i, ''), 'text': zh.get(i) or en.get(i) or short.get(i, ''),
                 'language': 'zh' if zh.get(i) else 'en', 'gen8': bool(zh.get(i) or en.get(i)), 'detail': short.get(i, '')}
        ability_meta[identifier(a['identifier'])] = entry

    zh, en, short = choose_text(table('item_flavor_text'), table('item_prose'), 'item_id', vg)
    item_meta = {}
    for item in table('items'):
        i = item['id']
        text = zh.get(i) or en.get(i) or short.get(i)
        if text:
            item_meta[identifier(item['identifier'])] = {'text': text, 'language': 'zh' if zh.get(i) else 'en',
                                                       'gen8': bool(zh.get(i) or en.get(i))}
    return {'source': 'PokéAPI CSV / Sword-Shield flavor text and English short effects',
            'revision': bundle['revision'], 'abilities': ability_meta, 'items': item_meta}


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source', type=Path)
    ap.add_argument('--project', type=Path, default=Path(__file__).resolve().parents[3])
    args = ap.parse_args()
    result = build(args.project.resolve(), args.source.resolve())
    dest = args.project/'pages/ac9/data/effects.js'
    dest.write_text('window.AC9_EFFECTS = '+json.dumps(result, ensure_ascii=False, separators=(',', ':'))+';\n', encoding='utf-8')
    print(f'Generated {len(result["abilities"])} ability entries and {len(result["items"])} item entries: {dest}')
