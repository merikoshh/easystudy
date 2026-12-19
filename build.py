from pathlib import Path
import zipfile,re,json,collections,hashlib
from lxml import etree as E
z=zipfile.ZipFile(next(Path('.').glob('986*.docx')))
read=lambda s:E.fromstring(z.read('word/'+s+'.xml'))
doc=read('document')
w='{'+doc.nsmap['w']+'}'
ps=list(doc.iter(w+'p'))
def val(p,t):
 a=p.find('.//'+w+t)
 return a.get(w+'val') if a is not None else None
def txt(p):
 return ''.join((a.text or '') if a.tag==w+'t' else '\t' if a.tag==w+'tab' and a.getparent().tag==w+'r' else '\n' if a.tag in [w+'br',w+'cr'] else '' for a in p.iter())
T=list(map(txt,ps))
M=[i for i,t in enumerate(T) if 'Жауап:' in t]

out=Path('data')
out.mkdir(exist_ok=True)
image=out/'image1.jpeg'
image.write_bytes(z.read('word/media/image1.jpeg'))
num=read('numbering')
styles=read('styles')
defs={a.get(w+'abstractNumId'):a for a in num.findall(w+'abstractNum')}
nums={a.get(w+'numId'):defs[val(a,'abstractNumId')] for a in num.findall(w+'num')}
assert val(nums['1'],'numFmt')=='decimal' and val(nums['1'],'start')=='1'
heads=[i for i,p in enumerate(ps) if val(p,'numId')=='1' and val(p,'ilvl')=='0' and val(p,'pStyle') in ('a3','a4')]
assert len(heads)==len(M)==90
def block(i):
 p=ps[i]
 b=dict(paragraph=i+1,text=T[i],style=val(p,'pStyle'))
 n=val(p,'numId')
 if n:
  l=val(p,'ilvl')
  fmt=nums[n].find(f"{w}lvl[@{w}ilvl='{l}']")
  b.update(numId=n,indent=int(l),marker=val(fmt,'lvlText'))
 if p.find('.//'+w+'drawing') is not None:b['image']=image.as_posix()
 if p.find('.//'+w+'pict') is not None:b['rule']=True
 if p.find('.//'+w+'sym') is not None:b['symbol']='F02D'
 return b
# Retain all native formatting, fields, discretionary hyphens and list definitions.
with zipfile.ZipFile(out/'original.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in z.namelist():archive.writestr(path,z.read(path))
people='Абай Махамбет Исатай Шортанбай Мұрат Құлыншақ Майлықожа Ақан Біржан Ыбырай Шоқан Сүйінбай Қатаған Шернияз Дулат Алмажан Шөже Базар Мәделі Көкбай Шәкәрім Мағауия Ақылбай Ескендір Сара Пушкин Лермонтов Крылов Жамбыл Құнанбай Әлихан Ахмет'.split()+['Сегіз сері','Жаяу Мұса','Балуан Шолақ']
research='Әуезов Байтұрсынұлы Бөкейхан Дулатұлы Аймауытұлы Марғұлан Мырзахметұлы Қоңыратбаев Жұмалиев Сүйіншәлиев Мұхамедханов Сыздықов Кенжебаев Досмұхамедұлы Радлов Потанин Үмбетаев Садырбаев'.split()
terms='айтыс поэма лирика сатира толғау дастан қисса эпос аңыз метафора эпитет теңеу назира мысал әңгіме аударма өлең қарасөз арнау жыр роман элегия портрет гипербола'.split()+['зар заман','қара сөз']
def unique(xs):return list(dict.fromkeys(xs))
def matches(xs,t):return [x for x in xs if re.search(r'(?<!\w)'+x,t,re.I)]
year=r'(?<!\d)[12]\d{3}(?!\d)'
Q=[]
for k,(h,m,end) in enumerate(zip(heads,M,heads[1:]+[len(ps)]),1):
 assert h<m<end and not any(t.strip() for t in T[h+1:m]) and T[m].startswith('Жауап:')
 a='\n'.join(T[m:end])
 t=T[h]+'\n'+a
 refs=unique(int(x) for x in re.findall(r'\b([1-9]\d?)\s*[-–]?\s*сұрақ',a,re.I))
 dates=unique(re.findall(year,t))
 names=matches(people,t)
 scholars=matches(research,t)
 concepts=matches(terms,t)
 works=unique(re.findall(r'[«“"]([^»“”«"\n]{2,85})[»”"]',t))
 words=collections.Counter(x for x in re.findall(r'[а-яәіңғүұқөһі]{5,}',a.lower()) if x not in 'жауап туралы болды болып деген кейін қазақ оның және ғасыр арқылы үлкен өзінің дейін бірге сонымен қарсы сияқты сұрақ'.split())
 keys=unique(matches(people+research+terms,T[h])+[x for x,c in words.most_common(10)])[:9]
 chunks=[]; cards=[]; blanks=[]; timeline=[]
 for j in range(m,end):
  s=T[j].removeprefix('Жауап:').strip()
  if not s:continue
  if not chunks or chunks[-1]['length']+len(s)>850:
   chunks.append(dict(start=j+1,length=0))
  chunks[-1].update(end=j+1,length=chunks[-1]['length']+len(s))
  for line in re.split(r'(?<=[.!?])\s+(?=[А-ЯІӘҚӨҰҮҒҢҺ\d])|\n',s):
   for d in unique(re.findall(year,line)):timeline.append(dict(year=d,text=line,paragraph=j+1))
   if 36<=len(line)<=350:
    hit=re.search(year,line) or re.search(r'(?<=«)[^»]{3,45}(?=»)',line) or re.search(r'\b[А-ЯӘІҢҒҮҰҚӨҺ][а-яәіңғүұқөһі]{4,}\b',line[1:])
    if hit:blanks.append(dict(prompt=line.replace(hit[0],'____'),answer=hit[0],paragraph=j+1))
 for c in chunks:
  sample='\n'.join(T[c['start']-1:c['end']]).removeprefix('Жауап:').strip()
  c['hint']=' · '.join([x for x in names+dates+concepts+keys if x.lower() in sample.lower()][:4]) or sample[:55]
  cards.append(dict(front='Ойды жалғастырыңыз. '+ ' '.join(sample.split()[:6])+'…',back=sample))
 assert cards
 if not blanks:
  x=max(re.findall(r'\w+',cards[0]['back']),key=len)
  blanks=[dict(prompt=cards[0]['back'].replace(x,'____'),answer=x,paragraph=chunks[0]['start'])]
 Q.append(dict(id=k,level=['Жеңіл','Орташа','Қиын'][(k-1)//30],question=T[h],originalAnswer=a,originalBlocks=[block(i) for i in range(m,end)],sourceParagraphs=dict(question=h+1,answerStart=m+1,answerEnd=end),dates=dates,people=names,works=works,researchers=scholars,literaryTerms=concepts,keywords=keys,relatedQuestions=[],answerReferences=refs,studyChunks=chunks,flashcards=cards,recallQuestions=[T[h]]+[f"{c['hint']} — осы тірек сөздерге қатысты не есіңізде қалды?" for c in chunks],fillInTheBlanks=blanks[:20],timelineEvents=sorted(timeline,key=lambda e:e['year']),mnemonicHints=[c['hint'] for c in chunks],warnings=[]))
conflicts=[
 ('Махамбеттің туған жылы',[41,2388]),
 ('Майлықожаның өмір сүрген жылдары',[344,378,387,810,1478]),
 ('Құлыншақтың өмір сүрген жылдары',[293,377,389,809]),
 ('Біржан салдың туған жылы',[383,815,1678,2707]),
 ('Сүйінбай мен Қатаған айтысының уақыты',[1629])]
for q in Q:
 def tags(x):return set(x['keywords']+x['people']+x['works']+x['literaryTerms'])
 others=[x for x in Q if x!=q and tags(x)&tags(q)]
 q['relatedQuestions']=unique(q['answerReferences']+[x['id'] for x in sorted(others,key=lambda x:-len(tags(x)&tags(q))/len(tags(x)|tags(q)))])[:4]
 for label,idx in conflicts:
  if any(q['sourceParagraphs']['answerStart']<=i<=q['sourceParagraphs']['answerEnd'] for i in idx):
   q['warnings'].append(dict(message='Құжатта әртүрлі берілген дерек',topic=label,evidence=[dict(id=sum(h<i for h in heads),paragraph=i,years=re.findall(year,T[i-1])) for i in idx]))
def dump(path,x):Path(path).write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf8')
path=out/'questions.json'
dump(path,Q)
data=json.loads(path.read_text(encoding='utf8'))
# Second pass using standard library XML parser, including tabs and manual breaks.
import xml.etree.ElementTree as ET
raw=ET.fromstring(z.read('word/document.xml')).find(w+'body').findall(w+'p')
plain=[''.join((x.text or '') if x.tag==w+'t' else {w+'tab':'\t',w+'br':'\n',w+'cr':'\n'}.get(x.tag,'') for r in p.iter(w+'r') for x in r) for p in raw]
sha=lambda b:hashlib.sha256(b).hexdigest()
restored=[]; checks=[]
for q in data:
 s=q['sourceParagraphs']; start=s['answerStart']-1;end=s['answerEnd']
 restored.extend(plain[len(restored):s['question']-1])
 restored.append(q['question'])
 gap=plain[len(restored):start]
 assert not any(x.strip() for x in gap)
 restored.extend(gap)
 blocks=[b['text'] for b in q['originalBlocks']]
 restored.extend(blocks)
 checks.append(dict(id=q['id'],match=blocks==plain[start:end] and '\n'.join(blocks)==q['originalAnswer'] and bool(q['originalAnswer'][6:].strip()),characters=len(q['originalAnswer']),sha256=sha(q['originalAnswer'].encode())))
levels=collections.Counter(q['level'] for q in data)
refs={q['id']:q['answerReferences'] for q in data if q['answerReferences']}
images=[b['paragraph'] for q in data for b in q['originalBlocks'] if b.get('image')]
tests=dict(ids=[q['id'] for q in data]==list(range(1,91)),levels=list(levels.values())==[30]*3,answers=all(c['match'] for c in checks),text=restored==plain==T,paragraphs=len(restored)==2827,image=images==[947] and image.read_bytes()==z.read('word/media/image1.jpeg'),references=refs=={45:[30],52:[51],61:[2],81:[6]})
print(tests,refs,[(i,a[:30],b[:30]) for i,(a,b) in enumerate(zip(T,plain)) if a!=b][:3])
dump('data-validation-report.json',dict(passed=all(tests.values()),tests=tests,count=len(data),levels=levels,paragraphs=len(raw),answerMarkers=len(M),answerBlocks=sum(len(q['originalBlocks']) for q in data),blankParagraphsOutsideAnswers=len(raw)-len(data)-sum(len(q['originalBlocks']) for q in data),imageParagraphs=images,imageSHA256=sha(image.read_bytes()),references=refs,conflicts=conflicts,answers=checks,questionsSHA256=sha(path.read_bytes())))
assert all(tests.values())
for q in data:
 for key in ['originalBlocks','originalAnswer']:del q[key]
dump(out/'study.json',data)
(out/'offline.js').write_text('const questions='+path.read_text(encoding='utf8')+';',encoding='utf8')
