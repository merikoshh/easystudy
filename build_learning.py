import json,re,math
from pathlib import Path
from collections import Counter
def read(name):return json.loads(Path('data/'+name+'.json').read_text(encoding='utf8'))
Q=read('questions')
P={b['paragraph']:b['text'] for q in Q for b in q['originalBlocks']}
owner={b['paragraph']:q['id'] for q in Q for b in q['originalBlocks']}
dates=read('dates')
relations=read('relations')
cards=[]; blanks=[]; tasks=[]
def card(kind,p,front,back):
 n=owner[p] if p>0 else -p
 cards.append(dict(q=n,p=p,kind=kind,front=front,back=back))
def first(p):return re.split(r'(?<=[.!?])\s+',P[p].removeprefix('Жауап:').strip())[0]
for p,year in [(41,'1803'),(2388,'1804'),(36,'1913'),(39,'1933'),(2137,'1971'),(2074,'1889'),(1944,'1899'),(1882,'1879'),(339,'1912'),(668,'1926')]:
 t=P[p];pos=t.index(year)
 start=t.rfind('. ',0,pos)+2 if '. ' in t[:pos] else 0
 end=t.find('. ',pos+len(year)+10)
 if p==39:end=t.index('монографиясын жазды.')+len('монографиясын жазды')
 if p==41:end=t.index('келген.')+len('келген')
 if p==1944:t=P[1940];start=0;end=t.index('өлеңі.')+len('өлеңі');p=1940
 if p==2074:t=Q[69]['question']+'\n'+t
 if p==2074:end=t.index('өлеңі.')+len('өлеңі')
 if end<0:end=len(t)
 card(0,p,f'{year} жылға қатысты осы жауапта қандай дерек берілген?',t[start:end+1].strip())
for x in relations:
 for work,p in x['works']:
  if work in ['Мақпал','Сұрша қыз','Жүрегім менің','Өлсем, орным қара жер','Алтышаһардың','Біржан-Сара','Қатағанмен айтысы']:continue
  if work=='Қыс':p=878
  card(1,p,'«'+work+'» қай қаламгерге қатысты?',x['name'])
 for who,work,p in x['research']:
  card(3,p,'«'+work+'» еңбегі қай зерттеушіге қатысты?',who)
for p,work in [(1787,'Ақ сиса'),(1828,'Сұрша қыз'),(2727,'Соғыс'),(1348,'Қарасай-Қази'),(796,'Ескендір'),(1892,'Асыл шөп'),(1311,'Еспембет'),(547,'Үш қиян'),(1020,'Мақпал – Сегіз')]:
 card(2,p,f'«{work}» шығармасының тақырыбы немесе негізгі ойы қандай?',P[p].strip() if p==1348 else '. '.join(P[p].split('. ')[:2]) if p==1020 else first(p))
for p,word in [(134,'Зар заман ақындары'),(716,'Қағытпа өлең'),(872,'Лирика'),(1154,'Ақындық айтыс'),(2112,'Нәзира'),(2701,'Сал'),(2703,'Сері')]:
 card(4,p,f'«{word}» ұғымы жауапта қалай түсіндіріледі?',P[p][:P[p].index('Абай және')].strip() if p==2112 else first(p))
for p,name,work in [(1886,'Злиха мен Бәтима','Асыл шөп'),(1310,'Ер Қосай','Еспембет'),(1828,'Арап батыр мен Сұрша қыз','Сұрша қыз'),(797,'Ескендір Зұлқарнайын','Ескендір')]:
 card(5,p,f'{name} қай шығармада кездеседі?',work)
card(6,135,'Зар заман ағымының өкілдерінен төртеуін атаңыз.',' · '.join(P[i] for i in range(135,139)))
card(6,1206,'ПОПС үлгісінде зар заманның қай екі өкілі мысалға алынған?',P[1206].split(':',1)[1])
card(6,2709,'Сал-серілер мен әнші-ақындар туралы жауаптағы үш тұлғаны атаңыз.','Біржан Қожағұлұлы · Жаяу Мұса · Балуан Шолақ')
for p,end,title in [(1101,1101,'Эпитет'),(1104,1105,'Метафора'),(1245,1245,'Теңеу'),(2779,2783,'Синтаксистік параллелизм')]:
 card(7,p,title+' тәсіліне осы жауаптан мысал келтіріңіз.','\n'.join(P[k] for k in range(p,end+1)))
allterms=set(x for q in Q for x in q['literaryTerms'])
names=set(x for q in Q for x in q['people']+q['researchers'])
names.update('Ыбырай Шоқан Махамбет Мағауия Ақылбай Злиха Бәтима Аристотель Алмажан Еспембет Жүсіпбек Әлихан Қатаған Көкбай Қасым Сара Дулат Ақтан Әсет Балуан'.split())
names.update(x['name'] for x in relations)
works=set(k for x in relations for k,p in x['works'])|set(k for x in relations for _,k,p in x['research'])
terms=allterms|set('теңеу кейіптеу метафора лирика сатира мысал толғау жыр эпос элегия эпитет аллитерация ассонанс ұйқас қағытпа дастан нәзира'.split())
def pat(items):
 return re.compile(r'(?<!\w)(?:'+'|'.join(re.escape(x) for x in sorted(items,key=lambda x:(-len(x),x)))+r')(?!\w)',re.I)
def stems(items):
 return re.compile(r'(?<!\w)(?:'+'|'.join(re.escape(x) for x in sorted(items,key=lambda x:(-len(x),x)))+r')[а-яіәөңүұғқһ]*',re.I)
patterns=[re.compile(r'(?<!\d)(?:1[5-9]|20)\d{2}(?:\s*[-–—]\s*(?:\d{4}|\d{2}))?(?!\d)'),stems(names),pat(works),stems(terms)]
sent=re.compile(r'(?<!ж\.)(?<![А-ЯӘҒҚҢӨҰҮҺІ]\.)(?<!Құнанбайұлы\.)(?<=[.!?])\s*(?=[«“"А-ЯӘҒҚҢӨҰҮҺІ\d])|\n+')
for q in Q:
 n=q['id'];candidates=[[],[],[],[]];used=set()
 for b in q['originalBlocks']:
  p=b['paragraph'];s=P[p]
  for line in sent.split(s):
   line=line.strip()
   if not 28<=len(line)<=460 or len(line.split())<5:continue
   for k,rx in enumerate(patterns):
    for m in rx.finditer(line):
     word=m[0]
     if k==0 and (p,word) in [(937,'1303'),(926,'1080'),(1686,'1000'),(2715,'1000')]:continue
     if k==1 and (not word[0].isupper() or word.startswith(('Абайла','Ақтаны','Сарап'))):continue
     if k==0 and word=='1883 – 19':word='1883'
     if k==2 and (len(word)<4 or not line[:m.start()].endswith(('«','“','"'))):continue
     if k==3 and (len(word)>15 or word.lower().startswith(('мысал','жырла','айтысқ','айтысып','өлеңле','жырлай','жырлап'))):continue
     if word.lower() in used or line.lower().count(word.lower())!=1:continue
     used.add(word.lower())
     candidates[k].append(dict(q=n,p=p,kind=k,answer=word,before=line[:m.start()],after=line[m.start()+len(word):]))
     break
 quota=min(45,max(5,math.ceil(len(q['originalAnswer'])/390)))
 picks=[group[j] for j in range(max(map(len,candidates))) for group in candidates if j<len(group)][:quota]
 if not picks:print('EMPTY',n,q['originalAnswer'][:100])
 blanks.extend(picks)
 for x in picks:
  if x['kind']==0:
   card(0,x['p'],'Қай жыл немесе жылдар аралығы айтылған?\n'+x['before']+'[… ]'+x['after'],x['answer'])
  else:card(8,x['p'],['','Қай есім түсіп қалған?','Қай шығарма аталған?','Қай термин түсіп қалған?'][x['kind']]+'\n'+x['before']+'[…]'+x['after'],x['answer'])
 # Recall the rest of a complete excerpt without revealing it on the front.
 for ch in q['studyChunks']:
  text='\n'.join(P[p] for p in range(ch['start'],ch['end']+1)).removeprefix('Жауап:').strip()
  if len(text)<55:continue
  take=re.match(r'(?:\S+\s+){4}',text)
  if not take or take.end()>len(text)-25:continue
  finish=next((m.end() for m in re.finditer(r'[.!?](?=\s|$)',text) if m.end()>max(80,take.end()+30)),len(text))
  if finish>950:continue
  card(8,ch['start'],'Үзінді қалай жалғасады?\n'+text[:take.end()]+'…',text[:finish])
def extract(p,item):
 text=P[p]
 if isinstance(item,str):
  assert item in text,(p,item)
  return item
 if item==0:return first(p)
 return text.strip()
def task(q,method,labels,refs,subject='',model=True):
 items=[]
 for raw in refs:
  p,x=raw if type(raw)==tuple else (raw,0)
  assert owner[p]==q,(q,p)
  items.append(dict(p=p,text=extract(p,x)))
 assert len(items)==len(labels.split('|'))
 tasks.append(dict(q=q,method=method,labels=labels.split('|'),items=items,subject=subject,model=model))
sw='Күшті жағы|Әлсіз жағы|Мүмкіндік|Қауіп'
pops='Пікір|Негіздеу|Мысал|Қорытынды'
ins='✓ Бұрыннан білемін|+ Жаңа ақпарат|− Ойыма қайшы|? Сұрағым бар'
task(46,'SWOT',sw,[1481,1484,1487,1490],model=False)
task(66,'SWOT',sw,[(1978,'үш сүю иманның, сенімнің тірегі'),(1978,'көңілінің байлаулы тұрағы жоқ'),(1972,'түрлі діндерге тең дәрежедегі бір көзбен қарауы'),(1978,'пайда, мақтан, әуесқойлық')])
for name,refs in [('Абай',[2422,2456,2483,2513]),('Шоқан',[2522,2564,2577,2600]),('Ыбырай',[2608,2639,2654,2682])]:task(85,'SWOT',sw,refs,name,False)
task(32,'ПОПС','Пікір|Ой|Мысал|Қорытынды',[(p,P[p].split(':',1)[1].strip()) for p in range(1204,1208)],model=False)
task(59,'ПОПС',pops,[1892,1894,1896,1898],model=False)
task(67,'ПОПС',pops,[1992,(1993,'ғылым, махаббат, әділетті — дін мен иманның шын негіздері'),1983,1991])
task(83,'ПОПС',pops,[2333,2336,2351,2379],model=False)
task(68,'INSERT',ins,[2027,2038,2045,2049],model=False)
task(88,'INSERT',ins,[2727,2726,2728,(2794,'Махамбеттің элегиялық өлеңдері аса суретті, тамаша көркем.')])
task(87,'Фишбоун','Мәселе · өнер иелері|Себеп · өнер тоғысы|Дәлел · тұлға|Түйін · ұлттық тағылым',[2696,(2696,'поэзия мен музыканы, халықтық ойын-сауық өнерін біріктірді'),2709,(2723,'Біз, қазіргі ұрпақ, сол кездегі талантты және көрнекті ақындарды біліп, есте сақтауымыз керек.')])
task(50,'Венн диаграммасы','Сүйінбай|Ортақ сипаты|Қатаған',[1634,1652,1647])
task(74,'Венн диаграммасы','Шығыс дәстүрі|Ортақ негіз|Абайдың ұстанымы',[(2112,'аға буын жырлап кеткен тақырыпты кейінгі толқын інілер қайта жырлап'),(2112,'сырттан келген аңыздар негізінде «Ескендір», «Масғұт», «Әзім» атты поэмаларын жазды.'),(2112,'өзінің гуманистік, ағартушылық идеяларына тікелей үндесетін оқиғаларды ғана алып')])
task(10,'Кластер','Шығармалар|Жер ұғымы|Сандық өрнек',[543,549,551])
task(57,'Кластер','Тұлға|Білім жолы|Оқулық қағидасы',[1863,1864,1868])
task(61,'Кластер','Зерттеуші|Басылым|Уақыт|Ықпалы',[1914,1915,1916,1917])
task(65,'Кластер','Зерттеу|Қара сөз|Рухани жаңғыру',[(1958,'Мұхтар Әуезов және Абайтану проблемалары'),1961,1965])
task(36,'Концептуалды кесте','Балалық шақ|Автор идеясы|Мінезі',[1310,(1311,'елге қорған ер туса'),(1313,'ақылды, әрі ақжүрек ел қорғаны болған батырдың психологиясын')])
task(55,'Концептуалды кесте','Ақ сиса · тақырып|Ақ сиса · тармақ|Сұрша қыз · тақырып|Сұрша қыз · тармақ',[1787,(1796,'Аттыдан жаяу жүріп кек аламын'),1828,1827])
# In both directions, limit recall to names actually indexed for this answer.
groups={}
for c in cards:
 if c['kind'] in (1,3):
  groups.setdefault((c['kind'],c['q'],c['back']),[]).append(c)
for (kind,q,person),group in groups.items():
 titles=list(dict.fromkeys(c['front'].split('»')[0].lstrip('«') for c in group))
 prompt='Осы сұрақта '+person+' есімімен байланысты қандай '+('шығарма' if kind==1 else 'зерттеу еңбегі')+' аталады?'
 card(kind,group[0]['p'],prompt,'\n'.join('«'+title+'»' for title in titles))
cards.sort(key=lambda x:x['q'])
print(len(cards),Counter(x['kind'] for x in cards),len(blanks),Counter(x['kind'] for x in blanks),len(tasks))
print([(n,sum(c['q']==n for c in cards)) for n in range(1,91) if sum(c['q']==n for c in cards)<3])
for x in tasks:
 assert all(i['text'] and i['text'] in P[i['p']] for i in x['items'])
for x in blanks:assert x['before']+x['answer']+x['after'] in P[x['p']]
assert all(len({c['back'] for c in cards if c['q']==n})>=2 and any(x['q']==n for x in blanks) for n in range(1,91))
assert len({x['q'] for x in tasks})==18
assert all(x['answer'] and x['answer'] not in (x['before']+x['after']) for x in blanks)
Path('learning-report.json').write_text(json.dumps(dict(questions=len(Q),cards=len(cards),cardTypes=Counter(x['kind'] for x in cards),minCards=min(Counter(x['q'] for x in cards).values()),blanks=len(blanks),blankTypes=Counter(x['kind'] for x in blanks),sourceMatches=len(blanks),templates=len(tasks),analysisQuestions=sorted({x['q'] for x in tasks})),indent=2))
Path('data/learning.json').write_text(json.dumps(dict(cards=cards,blanks=blanks,tasks=tasks),ensure_ascii=False),encoding='utf8')

