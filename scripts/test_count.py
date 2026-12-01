import re

with open('src/lib/mock-data.ts', 'r', encoding='utf-8') as f:
    text = f.read()

block = text[text.find('export const initialAcpmActions'):text.find('export const initialTasks')]
codes = re.findall(r"code:\s*'([^']+)'", block)
print(f"Total codes: {len(codes)}")
for c in codes:
    print(c)
