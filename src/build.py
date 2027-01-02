"""Arma juego/index.html a partir de src/. Uso: python3 src/build.py [prod|test|artefacto]
artefacto: arma dist/artefacto/ para publicarlo como artefacto de Claude (en línea por la sala del artefacto, sin PeerJS)."""
import sys, os, json, runpy
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda f: open(os.path.join(root, 'src', f), encoding='utf-8').read()
mode = sys.argv[1] if len(sys.argv) > 1 else 'prod'
three = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js' if mode != 'test' else '/test/three.module.js'
layout=json.loads(src('layout-v11.json'))
runpy.run_path(os.path.join(root, 'tools', 'check_furnishing.py'))['validate'](layout)
runpy.run_path(os.path.join(root, 'tools', 'check_tools.py'))['validate'](json.loads(src('tools-components.json')))
runpy.run_path(os.path.join(root, 'tools', 'check_items.py'))['validate'](json.loads(src('items-components.json')))
runpy.run_path(os.path.join(root, 'tools', 'check_furniture.py'))['validate'](json.loads(src('furniture-components.json')))
runpy.run_path(os.path.join(root, 'tools', 'export_room_modules.py'))['export'](layout)
s = src('shell2.html')
logic_files = ['stair-layout.js', 'placement-layout.js', 'logic2.js', 'rules3.js', 'rules4.js', 'decor-runtime.js', 'layout-rules.js', 'decor-rules.js', 'rules5.js', 'campaign-rules.js', 'ux-rules.js', 'nucleo-rules.js', 'lab.js', 'agarre-rules.js', 'pruebas-rules.js', 'ruptura-rules.js', 'velas-rules.js', 'net.js']
game_files = ['chars3d.js', 'alex-art.js', 'elenco-art.js', 'character-qc.js',
              'anima-art.js', 'house-art.js', 'superficies3d.js', 'casona-layout3d.js', 'furniture-props3d.js', 'decor3d.js', 'tools-art3d.js', 'items-art3d.js', 'furniture-art3d.js', 'game3d.js', 'casona3d.js', 'exterior3d.js', 'enseres3d.js',
              'base3d.js', 'snd3d.js', 'lab3d.js', 'casa3d.js', 'acustica3d.js', 'ambiente3d.js', 'luz3d.js', 'particulas3d.js', 'evidencias3d.js', 'campana3d.js', 'ui3d.js', 'agarre3d.js', 'ruptura3d.js','realista3d.js', 'presencia3d.js', 'opciones3d.js', 'rendimiento3d.js']
logic = '\n'.join(src(f) for f in logic_files).replace('/*LAYOUT_RUNTIME*/', src('layout-runtime.js'))
logic = 'const NDALayout=' + json.dumps(json.loads(src('layout-v11.json')), ensure_ascii=False, separators=(',', ':')) + ';\n' + logic
s = s.replace('/*LOGIC*/', logic).replace(
    '/*GAME*/', '\n'.join(('globalThis.NDAToolComponents='+json.dumps(json.loads(src('tools-components.json')),ensure_ascii=False,separators=(',', ':'))+';\n' if f=='tools-art3d.js' else 'globalThis.NDAItemComponents='+json.dumps(json.loads(src('items-components.json')),ensure_ascii=False,separators=(',', ':'))+';\n' if f=='items-art3d.js' else 'globalThis.NDAFurnitureComponents='+json.dumps(json.loads(src('furniture-components.json')),ensure_ascii=False,separators=(',', ':'))+';\n' if f=='furniture-art3d.js' else '')+src(f) for f in game_files)).replace(
    '/*THREEURL*/', three).replace('/*ASSET*/', 'assets/')
out = os.path.join(root, 'juego', 'index.html')
if mode == 'artefacto':
    import shutil
    destino = os.path.join(root, 'dist', 'artefacto'); shutil.rmtree(destino, ignore_errors=True)
    shutil.copytree(os.path.join(root, 'juego', 'assets'), os.path.join(destino, 'assets')); out = os.path.join(destino, 'index.html')
    peer = '<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>\n'; assert s.count(peer) == 1; s = s.replace(peer, '')
    s = s.replace('</title>', '</title>\n<meta name="claude:search" content="Juego de terror en 3D para navegador, en primera persona. De uno a cuatro investigadores exploran una casona mexicana, reúnen evidencias con siete herramientas y deducen qué ánima la habita. Se juega en solitario con bots o en línea con un código de sala.">', 1)
    i = s.index(src('net.js')) + len(src('net.js')); s = s[:i] + '\n' + src('sala-artefacto.js') + s[i:]
open(out, 'w', encoding='utf-8').write(s)
print('ok', mode, len(s))
