with open('src/components/sst/communication/CommunicationModule.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find header buttons in EFFECTIVENESS tab
start_btn = None
end_btn = None
for i, l in enumerate(lines):
    if '{/* Botones de Acción para el Líder SST y el Trabajador */}' in l:
        start_btn = i
    if start_btn is not None and i > start_btn and '</div>' in l and any('FICHA CONSOLIDADA' in lines[k] for k in range(i+1, min(i+6, len(lines)))):
        end_btn = i
        break

print(f"Header buttons lines: {start_btn+1} to {end_btn+1}")
print("".join(lines[start_btn:end_btn+1]))
