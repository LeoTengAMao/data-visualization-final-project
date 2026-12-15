#!/usr/bin/env python3
"""Create a small, fully offline Gen8 AC9 snapshot from the Starter PokéAPI CSV bundle.

Reads data/generated/pokemon-data.js (never edits it) and writes
  pages/ac9/data/ac9-data.js (standalone; no runtime fetch or server needed).
The supplied move data is factual, but the browser's battle math remains an
explicitly simplified instructional approximation, not a legality/damage engine.
"""
import argparse
import csv
import io
import json
from pathlib import Path

RELEVANT_MOVE_METHODS = {1, 2, 3, 4}  # level, egg, tutor, machine; PokéAPI method IDs
LANGUAGE_ID = 4  # 繁體中文 in PokéAPI
# A species-level parent alone cannot distinguish regional or alternate forms.
# Only listed non-default forms inherit. Unknown forms keep their own moves.
FORM_PARENTS = {
    'sandslash-alola': 'sandshrew-alola', 'ninetales-alola': 'vulpix-alola',
    'dugtrio-alola': 'diglett-alola', 'persian-alola': 'meowth-alola',
    'rapidash-galar': 'ponyta-galar', 'slowbro-galar': 'slowpoke-galar',
    'slowking-galar': 'slowpoke-galar', 'linoone-galar': 'zigzagoon-galar',
    'darmanitan-galar-standard': 'darumaka-galar',
    'darmanitan-galar-zen': 'darumaka-galar', 'darmanitan-zen': 'darumaka',
    'weezing-galar': 'koffing', 'mr-mime-galar': 'mime-jr',
    'perrserker': 'meowth-galar', 'sirfetchd': 'farfetchd-galar',
    'cursola': 'corsola-galar', 'obstagoon': 'linoone-galar',
    'runerigus': 'yamask-galar', 'mr-rime': 'mr-mime-galar',
    'lycanroc-dusk': 'rockruff-own-tempo', 'lycanroc-midnight': 'rockruff',
    'toxtricity-low-key': 'toxel', 'urshifu-rapid-strike': 'kubfu',
    'meowstic-female': 'espurr', 'aegislash-blade': 'doublade',
    **{f'gourgeist-{size}': f'pumpkaboo-{size}' for size in ('small','large','super')},
}


def evolution_parents(pokemon, species, available):
    default = {int(p['species_id']): pid for pid, p in pokemon.items() if p['is_default'] == '1'}
    by_name = {p['identifier']: pid for pid, p in pokemon.items()}
    parents = {}
    for pid in available:
        p = pokemon[pid]
        sid = int(p['species_id'])
        parent_sid = as_int(species[sid]['evolves_from_species_id'])
        name = p['identifier']
        if name in FORM_PARENTS:
            parent = by_name.get(FORM_PARENTS[name])
        elif default.get(sid) == pid:
            parent = default.get(parent_sid)
        else:
            continue
        if parent in available and int(pokemon[parent]['species_id']) == parent_sid:
            parents[pid] = parent
    return parents


def move_sources(pid, learnsets, parents):
    # Closest source wins. Never traverse descendants or sibling evolutions.
    result, seen = {}, set()
    while pid is not None and pid not in seen:
        seen.add(pid)
        for mid, methods in learnsets[pid].items():
            result.setdefault(mid, (pid, sorted(methods)))
        pid = parents.get(pid)
    return result


def rows(tables, name):
    text = tables.get(name)
    return list(csv.DictReader(io.StringIO(text))) if text else []


def as_int(value, default=0):
    try:
        return int(value)
    except (ValueError, TypeError):
        return default


def parse_bundle(path):
    raw = path.read_text(encoding='utf-8-sig')
    prefix = 'window.VisualDexData = '
    if not raw.startswith(prefix):
        raise ValueError(f'{path}: this file is not a VisualDex PokéAPI data bundle')
    payload = raw[len(prefix):].strip()
    if payload.endswith(';'):
        payload = payload[:-1]
    obj = json.loads(payload)
    if not isinstance(obj.get('tables'), dict):
        raise ValueError('Missing PokéAPI tables')
    return obj


def build(source):
    bundle = parse_bundle(source)
    tables = bundle['tables']
    needed = ('pokemon','pokemon_species','pokemon_species_names','pokemon_stats',
              'pokemon_types','pokemon_moves','moves','move_names','types',
              'type_efficacy','version_groups')
    missing = [key for key in needed if key not in tables]
    if missing:
        raise ValueError('Missing CSV tables: ' + ', '.join(missing))

    version = {r['identifier']: as_int(r['id']) for r in rows(tables,'version_groups')}
    vg = version.get('sword-shield')
    if vg is None:
        raise ValueError('Could not find version_group "sword-shield"')

    species = {as_int(r['id']): r for r in rows(tables, 'pokemon_species')}
    chinese = {as_int(r['pokemon_species_id']):r['name'] for r in rows(tables,'pokemon_species_names')
               if as_int(r['local_language_id']) == LANGUAGE_ID}
    type_name = {as_int(r['id']): r['identifier'].capitalize() for r in rows(tables,'types')
                 if r['identifier'] != 'unknown' and r['identifier'] != 'shadow'}

    # Eviolite eligibility: a species has a forward evolution in Gen8.
    evolving_species = {as_int(r['evolves_from_species_id']) for r in species.values()
                        if as_int(r['evolves_from_species_id']) > 0 and
                           as_int(r.get('generation_id'),99) <= 8}

    pokemon = {as_int(r['id']):r for r in rows(tables,'pokemon')
               if as_int(species.get(as_int(r['species_id']), {}).get('generation_id'),99) <= 8}

    moves = {}
    for row in rows(tables,'moves'):
        mid = as_int(row['id'])
        power = as_int(row['power'])
        if power <= 0 or as_int(row['damage_class_id']) not in (2,3):
            continue
        kind = 'physical' if as_int(row['damage_class_id']) == 2 else 'special'
        # Flags and variable-power effects are not all included in the CSVs.
        moves[mid] = {'id':row['identifier'], 'name':row['identifier'],
                      'en':row['identifier'], 'type':type_name.get(as_int(row['type_id']),'Normal'),
                      'category':kind,'power':power,
                      'accuracy':as_int(row['accuracy'],100) if row['accuracy'] else 100,
                      'priority':as_int(row['priority']), 'contact':False}
    for row in rows(tables,'move_names'):
        mid=as_int(row['move_id'])
        if mid in moves and as_int(row['local_language_id']) == LANGUAGE_ID:
            moves[mid]['name']=row['name']

    # Gen 8 version-group learnsets are the inclusion gate: no Gen 9-only Pokémon
    # or unavailable species slipped into a "Sword/Shield" model.
    learnsets = {}
    for row in csv.DictReader(io.StringIO(tables['pokemon_moves'])):
        if (as_int(row['version_group_id']) != vg or
            as_int(row['pokemon_move_method_id']) not in RELEVANT_MOVE_METHODS):
            continue
        pid,mid=as_int(row['pokemon_id']),as_int(row['move_id'])
        if pid in pokemon and mid in moves:
            learnsets.setdefault(pid, {}).setdefault(mid, set()).add(int(row['pokemon_move_method_id']))
    parents = evolution_parents(pokemon, species, learnsets)

    stat_map = {}
    for row in rows(tables,'pokemon_stats'):
        pid,sid=as_int(row['pokemon_id']),as_int(row['stat_id'])
        if pid in pokemon and sid in range(1,7):
            stat_map.setdefault(pid,{})[sid]=as_int(row['base_stat'])
    # Keep the Gen8 value if a historical value was explicitly supplied for it.
    for row in rows(tables,'pokemon_stats_past'):
        if as_int(row['generation_id']) == 8:
            pid,sid=as_int(row['pokemon_id']),as_int(row['stat_id'])
            if pid in stat_map and sid in range(1,7):
                stat_map[pid][sid]=as_int(row['base_stat'])

    types = {}
    for row in rows(tables,'pokemon_types'):
        pid=as_int(row['pokemon_id'])
        if pid in pokemon:
            t=type_name.get(as_int(row['type_id']))
            if t: types.setdefault(pid,[]).append((as_int(row['slot']),t))
    for row in rows(tables,'pokemon_types_past'):
        if as_int(row['generation_id']) == 8:
            pid=as_int(row['pokemon_id']);t=type_name.get(as_int(row['type_id']))
            if pid in pokemon and t:
                types[pid]=[(1,t)]  # historical override fallback; rare gen-specific forms

    ability_name = {as_int(row['id']):row['identifier'] for row in rows(tables,'abilities')}
    ability_map={}
    for row in rows(tables,'pokemon_abilities'):
        pid=as_int(row['pokemon_id'])
        if pid in pokemon:
            ability_map.setdefault(pid,[]).append(ability_name.get(as_int(row['ability_id']),''))

    team=[];used_moves=set()
    for pid,p in sorted(pokemon.items(),key=lambda kv:(as_int(kv[1]['species_id']),kv[0])):
        stats=stat_map.get(pid,{})
        if pid not in learnsets or len(stats)!=6 or not types.get(pid):
            continue
        sources = move_sources(pid, learnsets, parents)
        chosen = sorted(sources, key=lambda m: (
            -moves[m]['power'] * moves[m]['accuracy'], -moves[m]['power'], m))
        used_moves.update(chosen)
        species_id=as_int(p['species_id']);base_name=chinese.get(species_id,p['identifier'])
        is_default=as_int(p.get('is_default'))==1
        local_name=base_name if is_default else f"{base_name} ({p['identifier']})"
        team.append({'id':pid,'speciesId':species_id,'name':local_name,'en':p['identifier'],
                     'types':[t for _,t in sorted(types[pid])],
                     'stats':[stats[i] for i in range(1,7)],'canEvolve':species_id in evolving_species,
                     'moves':[moves[m]['id'] for m in chosen],
                     'moveSources':{moves[m]['id']:sources[m] for m in chosen},
                     'enemyMove':moves[chosen[0]]['id'],
                     'abilities':sorted(set(n for n in ability_map.get(pid,[]) if n))})

    if not team:
        raise ValueError('No Sword/Shield learnsets found; verify the PokéAPI snapshot')
    # Keep only the moves used in the current selection (keeps client file small).
    move_map={moves[m]['id']:{k:v for k,v in moves[m].items() if k!='id'} for m in sorted(used_moves)}

    efficacy={}
    for row in rows(tables,'type_efficacy'):
        a=type_name.get(as_int(row['damage_type_id']))
        b=type_name.get(as_int(row['target_type_id']))
        if a and b:
            efficacy.setdefault(a,{})[b]=as_int(row['damage_factor'])/100
    # v8's type-effectiveness chart should use the current 18 types.

    # Item labels/descriptions come from PokéAPI; effect *formulas* are separately
    # curated in data/demo/ac9-demo.js. Non-modeled items are NOT comparators.
    zh_items = {as_int(r['item_id']):r['name'] for r in rows(tables,'item_names')
                if as_int(r['local_language_id']) == LANGUAGE_ID}
    en_items = {as_int(r['item_id']):r['name'] for r in rows(tables,'item_names')
                if as_int(r['local_language_id']) == 9}
    desc_items = {as_int(r['item_id']):r.get('short_effect','') for r in rows(tables,'item_prose')
                  if as_int(r['local_language_id']) == 9}
    item_meta = {r['identifier']:{'id':as_int(r['id']),
                   'name':zh_items.get(as_int(r['id'])) or en_items.get(as_int(r['id'])) or r['identifier'],
                   'en':en_items.get(as_int(r['id']),r['identifier']),
                   'description':desc_items.get(as_int(r['id']), '')}
                 for r in rows(tables,'items')}
    result={'source':'PokéAPI CSV / Pokémon Showdown reviewed item rules',
            'revision':bundle.get('revision','unknown'),'generation':8,
            'versionGroup':'sword-shield','roster':team,'moves':move_map,
            'typeTable':efficacy,'itemMeta':item_meta,'meta':{'pokeapiItems':len(item_meta),
                'availablePokemon':len(team),'moves':len(move_map),
                'methodIds':sorted(RELEVANT_MOVE_METHODS),
                'description':'Sword/Shield damaging moves, including supported pre-evolutions. Not a legality checker.'}}
    return result


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('project', nargs='?', type=Path, default=Path(__file__).resolve().parents[3])
    ns=ap.parse_args()
    folder=ns.project.resolve()
    inp=folder/'data/generated/pokemon-data.js'
    dest=folder/'pages/ac9/data/ac9-data.js'
    if not inp.is_file():
        raise SystemExit(f'ERROR: missing {inp}. Run python scripts/setup.py first.')
    result=build(inp)
    dest.parent.mkdir(parents=True,exist_ok=True)
    tmp=dest.with_suffix('.js.tmp')
    tmp.write_text('window.AC9_DATA = '+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    tmp.replace(dest)
    print(f"Generated {dest} ({dest.stat().st_size:,} bytes) - {result['meta']['availablePokemon']} Pokemon/forms, {result['meta']['moves']} moves, Gen8 sword-shield")
    print('No source datasets were changed.')

if __name__=='__main__': main()
