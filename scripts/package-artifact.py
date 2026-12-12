"""Turn `expo export -p web` output into a folder that can be hosted under any sub-path
(e.g. a Claude artifact): relative asset/chunk paths, no top-level `_` names, router starts at '/'.
Usage: python3 scripts/package-artifact.py <expo-export-dir> <out-dir>"""
import glob, os, shutil, sys
src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out)
os.chdir(out)
if os.path.exists('metadata.json'): os.remove('metadata.json')
os.rename('_expo', 'x'); os.rename('assets/__node_modules', 'assets/nm')
for p in glob.glob('x/static/js/web/*.js'):
    s = open(p).read()
    s = s.replace('"/_expo/', 'globalThis.__B+"x/').replace('"/assets/', 'globalThis.__B+"assets/').replace('assets/__node_modules/', 'assets/nm/')
    open(p, 'w').write(s)
s = open('index.html').read()
s = s.replace('href="/_expo/', 'href="x/').replace('src="/_expo/', 'src="x/').replace('href="/', 'href="')
boot = ("<script>{try{globalThis.__B=new URL('.',location.href).href;var b=document.createElement('base');b.href=globalThis.__B;"
        "document.head.appendChild(b);history.replaceState(null,'','/')}catch(e){globalThis.__B=globalThis.__B||'./'}}</script>")
s = s.replace('</title>', '</title>\n    ' + boot, 1)
open('index.html', 'w').write(s)
print('packaged', out)
