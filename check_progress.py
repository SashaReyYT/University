"""Перевіряє зовнішній журнал і поточну гілку app/. Не змінює файли."""
from pathlib import Path
import re
import subprocess
import sys

BASE = Path(__file__).resolve().parent
APP = BASE / 'app'


def stop(msg):
    print('Потрібна звірка. ' + msg, file=sys.stderr)
    sys.exit(2)


def git(*args, optional=False):
    res = subprocess.run(['git', '--no-optional-locks', '-C', str(APP), *args],
                         text=True, capture_output=True, encoding='utf-8')
    if res.returncode and not optional:
        stop(res.stderr.strip() or 'Git не відповідає.')
    return res.stdout.strip()


def main():
    text = (BASE / 'PROGRESS.md').read_text(encoding='utf-8')
    plan = (BASE / 'ChooseUniversity-Plan.md').read_text(encoding='utf-8')
    planned = re.findall(r'^### (\d{2}) · (.+)\n\n`([^`\n]+)`', plan, re.M)
    rows = [[v.strip() for v in line.strip('|').split('|')]
            for line in text.splitlines() if re.match(r'^\|\s*\d+\s*\|', line)]
    if len(rows) != 23 or len(planned) != 23:
        stop('У плані й журналі має бути по 23 кроки.')
    done = []
    for i, row in enumerate(rows):
        if len(row) != 6 or row[:2] != list(planned[i][:2]) or row[0] != f'{i+1:02}':
            stop(f'Перевір порядок і назву кроку {i+1:02}.')
        num, name, status, sha, evidence, contribution = row
        if status not in {'TODO', 'ACTIVE', 'BLOCKED', 'DONE'}:
            stop(f'Невідомий статус кроку {num}.')
        if i > len(done) and status != 'TODO':
            stop('Пропущено попередній крок або відкрито кілька кроків одночасно.')
        if status == 'DONE':
            if not re.fullmatch(r'[0-9a-f]{40}(?:[0-9a-f]{24})?', sha):
                stop(f'Крок {num} має містити повний SHA.')
            if any(v in ('', '—', '-') for v in [evidence, contribution]):
                stop(f'У кроці {num} бракує результату або внеску.')
            done.append(sha)
        elif sha not in ('', '—', '-'):
            stop(f'Крок {num} має SHA без статусу DONE. Перевір коміт.')
    if (BASE / '.git').exists():
        stop('Батьківська робоча папка опинилася у Git. Перевір розміщення пакета.')
    parent = subprocess.run(['git','-C',str(BASE),'rev-parse','--show-toplevel'],
                            capture_output=True,text=True)
    if parent.returncode == 0:
        stop('Пакет розміщено всередині іншого репозиторію.')
    history = []
    dirty = ''
    if APP.is_symlink():
        stop('Замість app/ виявлено символьне посилання.')
    if (APP / '.git').exists():
        if Path(git('rev-parse','--show-toplevel')).resolve() != APP:
            stop('Git вказує на інший корінь.')
        print('Гілка —', git('branch','--show-current') or 'detached HEAD')
        if git('rev-parse','--verify','HEAD',optional=True):
            history = git('rev-list','--reverse','HEAD').splitlines()
        dirty = git('status','--short','--untracked-files=normal')
        if dirty:
            print('Локальні зміни. Звір із журналом до редагування.\n'+dirty)
    elif APP.exists() and (not APP.is_dir() or any(APP.iterdir())):
        stop('app/ містить файли без власного Git. Перевір стан перед ініціалізацією.')
    for i, sha in enumerate(done):
        if i >= len(history) or history[i] != sha:
            stop(f'Крок {i+1:02} не збігається з поточною історією Git.')
    if len(history) > len(done):
        stop('У Git є незареєстрований коміт '+history[len(done)]+
             '. Перевір git show та віднови запис у PROGRESS.md. Не дублюй коміт.')
    print(f'Завершено {len(done)} із 23.')
    if len(done) == len(rows):
        if dirty:
            stop('Усі кроки записано, але лишилися незбережені правки.')
        pending = text.count('- [ ]')
        print(f'Перевірки приймання без відмітки — {pending}.')
        return
    i = len(done)
    num, name, state = rows[i][:3]
    print(f'Поточний крок {num} · {name} · {state}')
    print(planned[i][2])
    if state == 'BLOCKED':
        print('Спершу усунь блокер. ' + rows[i][4])
        sys.exit(3)
    if dirty and state != 'ACTIVE':
        stop('Незавершені правки без активного кроку. Перевір їх перед стартом.')


if __name__ == '__main__':
    try:
        main()
    except (OSError,UnicodeError) as exc:
        stop(str(exc))
