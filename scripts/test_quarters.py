with open('src/lib/annual-work-plan-mock.ts', 'r', encoding='utf-8') as f:
    code = f.read()

import re
occs = re.findall(r"month:\s*(\d+),\s*year:\s*\d+,\s*status:\s*'([^']+)'", code)
print(f"Total occurrences found: {len(occs)}")
by_month = {}
for m, st in occs:
    m = int(m)
    by_month.setdefault(m, {'total': 0, 'cumplida': 0, 'en_ejecucion': 0, 'vencida': 0})
    by_month[m]['total'] += 1
    if 'CUMPLIDA' in st:
        by_month[m]['cumplida'] += 1
    elif 'EJECUCION' in st:
        by_month[m]['en_ejecucion'] += 1
    elif 'VENCIDA' in st:
        by_month[m]['vencida'] += 1

print("Monthly breakdown:")
for m in sorted(by_month.keys()):
    t = by_month[m]['total']
    c = by_month[m]['cumplida']
    pct = round((c / t) * 100) if t > 0 else 0
    print(f"Month {m}: Total={t}, Cumplida={c}, %={pct}%")

print("\nQuarterly breakdown:")
for q, months in [(1, [1,2,3]), (2, [4,5,6]), (3, [7,8,9]), (4, [10,11,12])]:
    t = sum(by_month.get(m, {}).get('total', 0) for m in months)
    c = sum(by_month.get(m, {}).get('cumplida', 0) for m in months)
    pct = round((c / t) * 100) if t > 0 else 0
    print(f"Q{q} (months {months}): Total={t}, Cumplida={c}, %={pct}%")
