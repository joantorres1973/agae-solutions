with open('src/components/sst/communication/CommunicationModule.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for idx, line in enumerate(lines):
    if 'Survey' in line or 'survey' in line or 'Ficha' in line or 'ficha' in line or 'EFFECTIVENESS' in line or 'Eficacia' in line:
        if idx < 400 or idx > 1000:
            print(f'{idx+1}: {line.strip()[:100]}')
