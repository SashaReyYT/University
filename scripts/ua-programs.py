import json
import sys
from collections import defaultdict
from pathlib import Path

source = Path(sys.argv[1])
target = Path('src')

def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def save(name, data):
    (target / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')

schools = {s['id'] for s in read(target / 'ukraine.json')}
registry = {r['Код']: r for r in read(source / 'ua27.json') if r.get('Регіон (фактична)')}
assert schools == {uid for uid, r in registry.items() if not r.get("Дата блокування суб'єкта освітньої діяльності в ЄДЕБО")}
archived = []
programs = defaultdict(set)
funded = set()
names = {}
legacy = {code: group for group, codes in {
    'A': '011 013 017', 'B': '022 032', 'C': '051 053 061 291', 'D': '071 072 073 075 081 281',
    'E': '106', 'F': '121 122', 'G': '132 133 192', 'I': '221 222', 'J': '242', 'K': '262',
}.items() for code in codes.split()}
for pair in '1-40 1-520 1-530 1-610 1-620 2-40 2-520 2-530 2-610 2-620 2-630 2-640 7-640 7-650 10-640 9-30 9-40 9-510 9-520 9-530'.split():
    degree, basis = pair.split('-')
    for row in read(source / f'entry-{pair}.json'):
        assert row['Рік вступу'] == 2025
        uid = row['Код']
        if uid not in registry:
            continue
        code = row['Код спеціальності']
        names[code] = row['Назва спеціальності']
        title = ' '.join(row['Освітня програма'].split())
        if title:
            key = uid, degree, code, title
            programs[key].add(basis)
            if basis == '40' and any(value for label, value in row.items() if '(бюджет)' in label):
                funded.add(key)

by_school = defaultdict(list)
counts = defaultdict(int)
for (uid, degree, code, title), bases in sorted(programs.items()):
    by_school[uid].append([degree, code, title, sorted(bases), (uid, degree, code, title) in funded])
    if '40' in bases and uid in schools:
        counts[code] += 1

for uid in sorted(set(by_school) - schools):
    r = registry[uid]
    assert r["Дата блокування суб'єкта освітньої діяльності в ЄДЕБО"]
    archived.append(dict(id=uid, name=r['Назва закладу освіти'], short=r['Коротка назва'],
                         city=r['Населений пункт (фактична)'], region=r['Регіон (фактична)'],
                         owner=r['Форма власності'], branch=bool(r['Код головного закладу']),
                         site='', fields=[], archived=True))

specialties = {code: dict(name=name, group=legacy[code] if code.isdigit() else code[0], count=counts[code])
               for code, name in sorted(names.items())}
save('uaPrograms.json', dict(programs=by_school, archived=archived))
save('uaSpecialties.json', specialties)
save('uaStats.json', dict(schools=len(schools), withPrograms=len(schools.intersection(by_school)),
                          programs=sum(len(by_school[i]) for i in schools), archive=len(archived),
                          archivedPrograms=len(programs)-sum(len(by_school[i]) for i in schools)))
