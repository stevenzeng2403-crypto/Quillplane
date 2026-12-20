"""Create a self-contained app. Python 3.10+, no third-party dependencies."""
from pathlib import Path
import argparse, html, re, base64, json

ROOT = Path(__file__).resolve().parent
def read(name):
    return (ROOT/name).read_text(encoding='utf8')

def build():
    page=read('index.template.html')
    files=['studio.html','studio.css','studio.js','profile.js','replay.js',
           'strings.js','han.js','engine.js','layout.js','export.js','project.js',
           'LICENSE','ARPHICPL.TXT','OFL.txt','han.b64','latin.json']
    for name in files:
        token='@@'+name+'@@'
        if page.count(token)!=1:
            raise ValueError('Expected one slot for '+name)
        data=read(name)
        if name in ('LICENSE','ARPHICPL.TXT','OFL.txt'):
            data=html.escape(data.rstrip())
        if name=='han.b64':
            data=data.strip()
            base64.b64decode(data,validate=True)
        if name=='latin.json':
            json.loads(data)
        page=page.replace(token,data)
    if re.search(r'@@[\w.]+@@',page):
        raise ValueError('Unresolved template slot')
    return page

def write(name,data):
    (ROOT/name).write_text(data,encoding='utf8',newline='\n')
    print(name, len(data.encode('utf8')), 'bytes')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--test',action='store_true',help='Also build the browser regression suite')
    parser.add_argument('--pages',action='store_true',help='Refresh docs/index.html for GitHub Pages')
    args=parser.parse_args()
    page=build()
    write('Quillplane.html',page)
    if args.pages:
        (ROOT/'docs').mkdir(exist_ok=True)
        write('docs/index.html',page)
    if args.test:
        end='\n})();\n</script>'
        assert page.count(end)==1
        write('test.html',page.replace(end,'\n'+read('test.js')+end))
