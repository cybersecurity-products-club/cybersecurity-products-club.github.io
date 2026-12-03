#!/usr/bin/env python3
"""Local registry administration; never uploads files."""
import argparse, datetime, hashlib, json, re
from pathlib import Path
from urllib.parse import urlencode
REG=Path(__file__).with_name('certificates.json')
BASE='https://cybersecurity-products-club.github.io/verify.html'
def certid(s):
    s=s.strip().upper()
    if not re.fullmatch(r'PPC-\d{4}-[PWJ]-\d{4,}',s): raise argparse.ArgumentTypeError('Invalid certificate ID')
    return s
def url(s): return BASE+'?'+urlencode({'id':s})
p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest='cmd',required=True)
for command in ('add','revoke','url','qr'):
    x=sub.add_parser(command);x.add_argument('id',type=certid)
    if command=='add': x.add_argument('date',type=datetime.date.fromisoformat);x.add_argument('pdf',type=Path)
    if command=='qr': x.add_argument('output',type=Path)
a=p.parse_args()
if a.cmd=='url': print(url(a.id));raise SystemExit
if a.cmd=='qr':
    try: import qrcode
    except ImportError: p.error("Install qrcode locally: python3 -m pip install 'qrcode[pil]'")
    qrcode.make(url(a.id)).save(a.output);print(a.output);raise SystemExit
rows=json.loads(REG.read_text(encoding='utf-8')); matches=[r for r in rows if r['id']==a.id]
if a.cmd=='add':
    if matches:p.error('Certificate ID already exists')
    if not a.pdf.is_file() or a.pdf.suffix.lower()!='.pdf' or not a.pdf.stat().st_size or a.pdf.stat().st_size>50*1024*1024:p.error('Choose a non-empty PDF up to 50 MB')
    with a.pdf.open('rb') as f:
        h=hashlib.sha256()
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    digest=h.hexdigest()
    if any(r['sha256']==digest for r in rows):p.error('PDF hash already registered')
    rows.append({'id':a.id,'date':a.date.isoformat(),'status':'valid','sha256':digest})
else:
    if len(matches)!=1:p.error('Certificate not found or duplicate ID')
    matches[0]['status']='revoked'
_tmp=REG.with_suffix('.tmp');_tmp.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');_tmp.replace(REG)
print('Updated',REG)
