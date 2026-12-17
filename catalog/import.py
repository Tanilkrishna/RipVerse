"""Build an offline review batch. No web publication from this script."""
import hashlib,json,zipfile,sys,subprocess,re
from pathlib import Path
from datetime import date
cache=Path(sys.argv[1] if len(sys.argv)>1 else '.imports')
cache.mkdir(exist_ok=True)
sources={}
def get(name,url):
    p=cache/name
    if not p.exists():
        tmp=p.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--retry','3',url,'-o',str(tmp)],check=True)
        tmp.replace(p)
    sources[name]={'url':url,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
    return p
football=[]
for year in range(2006,2023,4):
    path=get(f'{year}.json',f'https://raw.githubusercontent.com/openfootball/worldcup.json/master/{year}/worldcup.json')
    for m in json.loads(path.read_text())['matches']:
        scores=m['score']
        if isinstance(scores,dict):scores=scores['ft']
        football.append([m['date'],m['team1'],m['team2'],*scores,str(year)])
cricket=[]
with zipfile.ZipFile(get('odis.zip','https://cricsheet.org/downloads/odis_json.zip')) as z:
    for f in z.namelist():
        if not re.fullmatch(r'\d+\.json',f):continue
        m=json.loads(z.read(f))
        info=m['info']
        if info['dates'][0]>'2024-12-31' or 'winner' not in info['outcome'] or 'method' in info['outcome']:continue
        ins=m['innings']
        if len(ins)!=2 or any('penalty_runs' in i for i in ins):continue
        scores=[sum(b['runs']['total'] for o in i['overs'] for b in o['deliveries']) for i in ins]
        if scores[0]==scores[1] or ins[int(scores[1]>scores[0])]['team']!=info['outcome']['winner']:continue
        cricket.append([info['dates'][0],ins[0]['team'],ins[1]['team'],*scores,f[:-5],info['gender']])
cricket=sorted(cricket,reverse=True)[:914]
if len(cricket)!=914 or len(football)!=320:raise ValueError('Incomplete sources')
rows=cricket+football
seen=set()
for row in rows:
    day,a,b,x,y,key,*rest=row
    date.fromisoformat(day)
    if not all(re.fullmatch(r"[\w .’'()-]+",s) for s in [a,b,key,*rest]) or not all(type(v)==int and 0<=v<=600 for v in (x,y)):raise ValueError(row)
    ident=(day,a,b,*rest)
    if ident in seen:raise ValueError('Duplicate '+str(row))
    seen.add(ident)
batch=json.dumps(rows,ensure_ascii=False,indent=None).replace('], [','],\n[')
digest=hashlib.sha256(batch.encode()).hexdigest()
Path('catalog/pending.json').write_text(batch)
Path('catalog/pending.sources.json').write_text(json.dumps({'digest':digest,'sources':sources},indent=2))
print(len(rows),'historical matches staged for review',digest)
