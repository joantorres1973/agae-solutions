import os

target = "setActiveTab('reportes')"
for root, dirs, files in os.walk('src'):
    for file in files:
        if file.endswith('.tsx'):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
                if target in content:
                    lines = content.splitlines()
                    for idx, line in enumerate(lines):
                        if target in line:
                            print(f'{path}:{idx+1}: {line.strip()[:100]}')
