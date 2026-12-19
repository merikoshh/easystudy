"""Build the local date index from originalBlocks. Offsets are Unicode code points."""
import json,re
from pathlib import Path
from collections import Counter
def read(f):return json.loads(Path(f).read_text(encoding='utf8'))
Q=read('data/questions.json')
P={b['paragraph']:b['text'] for q in Q for b in q['originalBlocks']}
owner={b['paragraph']:q['id'] for q in Q for b in q['originalBlocks']}
def write(f,x):Path(f).write_text(json.dumps(x,ensure_ascii=False,indent=1),encoding='utf8')
authors={}
def assign(target,groups):
 for line in groups.strip().splitlines():
  name,nums=line.split(':')
  for s in nums.split():
   r=list(map(int,s.split('-')))
   for k in range(r[0],r[-1]+1):target[k]=name
assign(authors,'''Абай:2 6 16 18 20 29 61-70 74 81-82 89-90
Махамбет:3 41-44 88
Құлыншақ:5
Майлықожа:7 46
Ақан сері:9 54
Мұрат:10 22 39 40
Сегіз сері:11
Шортанбай:12 37 38
Халел Досмұхамедұлы:13
Ыбырай:14 19 27 28 57-60 86
Шернияз:15
Біржан:21 47 53
Алмажан:23
Шөже:25
Базар:26
Шоқан:31 71-73 75-80
Дулат:33-36
Сүйінбай:49 50
Жаяу Мұса:55''')
byP={}
assign(byP,'''Сәбит Мұқанов:7 8
Мұрат:173 2410
Дулат:180 198
Шортанбай:222 2414
Албан Асан:231 274 278
Әбубәкір:280
Ақылбай:300
Әсет:307
Көкбай:315 2258 2259 2263 2264
Мағауия:318 320
Тайыр Жомартбаев:331 336 337 339
Тұрағұл:341
Мәделі:376 385 808 818
Құлыншақ:377 389 809
Майлықожа:378 387 810 822
Базар:379 811
Бұдабай:382 814
Біржан:383 815 1678 2707
И. Гаспринский:1068
Сүйінбай:1474
Шернияз:717 1676 2407 2409 2705
Жаяу Мұса:1682 1686 1688 2711 2715 2717
Ақан сері:1690 2719
Балуан Шолақ:1692 2721
Абай:1853 2456 2482
Ыбырай:1854
Шоқан:1855 2573
Махамбет:2351 2388''')
# Source-reviewed life ranges, including descriptions between birth and death.
life={}
assign(life,'''Әлихан Бөкейхан:30
Ахмет Байтұрсынұлы:36
Міржақып Дулатұлы:37
Жүсіпбек Аймауытұлы:38
Мұхтар Әуезов:39
Мұрат:173 535 933 2410
Дулат:180 1210 1268
Шортанбай:222 1315 2414
Албан Асан:231
Әбубәкір:280
Құлыншақ:293 377 809
Майлықожа:344 378 387 810 1478
Мәделі:376 385 808
Базар:379 811
Бұдабай:382 814
Біржан:383 815 1678 2707
Сегіз сері:557 606
Халел Досмұхамедұлы:667
Шернияз:717 1676 2407 2705
Шөже:998
Сүйінбай:1474 1553
Ақан сері:1690 1753 2719
Балуан Шолақ:1692 2721
Абай:1853
Ыбырай:1854
Шоқан:1855 2105
Махамбет:2388''')
ranges={(p,0):name for p,name in life.items()}
for p in [222,293,2414]:ranges[p,2]=life[p]
for i in [6,9,14]:ranges[293,i]='Құлыншақ'
ranges[1020,1]='Сәрсенбай'
for p,idx,names in [(1857,0,['Мұрат','Шортанбай','Әбубәкір Шоқанұлы']),(2331,5,['Абай','Ыбырай','Шоқан','Мұрат','Шортанбай','Әбубәкір Шоқанұлы'])]:
 for i,name in enumerate(names):ranges[p,idx+i*2]=name
# category indices: lifespan, writing, publication, research, history, education
categories={}
assign(categories,'''2:43 45-47 198 231 280 339 385 387 668 818 822 850 926 933 935 937 951 1021 1049 1077 1086 1210 1212 1317 1350 1367 1607 1628 1686 1872 1882 1926 1937 1940 1948 2074 2409 2456 2482 2573 2715 2802
3:7 8 30 36-39 48 125 134 274 293 298 599 927 966 998 1020 1084 1360-1365 1605 1688 1913 2082-2084 2094 2116-2150 2225 2254 2804 2717
1:545 963 1068 1081 1921 1924 1944 1995 2054-2071 2112 2258
5:318 336 337 393 1864 1866 1876 2078 2079 2686 2689 2691''')
single={41,300,331,389,392,568,1682,1781,2077,2086,2711}
def category(p,y,i):
 if p in single or (p,y) in [(278,1915),(293,1840),(307,1867),(315,1861),(341,1934),(387,1835),(940,1823)]:return 0
 if p==307:return 5
 if p==341 and y in [1909,1927] or p==315 and y==1933:return 2
 if p==545 and y!=1880 or p==926 and y==1871 or p==2409 and y==1836:return 4
 if (p,y) in [(1937,1893),(1940,1899),(2074,1889),(2796,1898)]:return 1
 if p==1937 and y>=1935 or p==1628 and y==1937 or p==1367 and y==1927 or p==280 and y==1933 or p==937 and y in [1927,1958] or p==278 and y==1996:return 3
 if p==1214 and y>1900:return 3
 if p==963 and y>=1900:return 2
 if p==2259 and y in (1933,1934,1924):return 3
 return int(categories.get(p,4))
titles={339:'Балаларға жеміс',545:'Сарыарқа',668:'Аламан',848:'Қалың елім, қазағым, қайран жұртым',850:'Қалың елім, қазағым, қайран жұртым',1049:'Мұсылманшылық тұтқасы',1068:'Орыс мұсылмандығы',1081:'Қансонарда бүркітші шығады аңға',1086:'Қансонарда бүркітші шығады аңға',1210:'Өсиетнама',1872:'Киргизская хрестоматия',1882:'Қазақ хрестоматиясы',1937:'Бойы бұлғаң',1940:'Жүрегім менің- қырық жамау',1944:'Жүрегім менің- қырық жамау',1948:'Жүрегім менің- қырық жамау',1995:'отыз бесінші қара сөзі',2074:'Болыс болдым, мінеки',2258:'Абай – ақындардың ұстазы',2796:'Өлсем, орным қара жер, сыз болмай ма',2802:'Өлсем, орным қара жер, сыз болмай ма'}
categories[848]=1
def warn(person,p,c,y):
 if c==0:return {'Махамбет':'Туған жылы · 1803 / 1804','Дулат':'Қайтыс болған жылы · 1871 / 1874','Біржан':'Туған жылы · 1831 / 1834','Құлыншақ':'Өмір жылдары · 1840–1911 / 1831–1901 / 1831–1892','Майлықожа':'Қайтыс болған жылы · 1898 / 1889','Албан Асан':'Қайтыс болған жылы · 1916 / 1915'}.get(person,'')
 if p==1629:return 'Айтыстың мерзімі туралы нұсқалар · 1852 / 1847 / 1848'
 if (p,y) in [(30,1905),(341,1909),(2456,1909)]:return 'Абайдың алғашқы басылымы · 1905 / 1909'
 return ''
events=[];excluded=[]
for p,t in P.items():
 n=owner[p]
 matches=list(re.finditer(r'(?<!\d)[12]\d{3}(?!\d)',t))
 i=0
 while i<len(matches):
  item=matches[i];start,end=item.span();year=int(item[0]);first=i
  i+=1
  if (p,year) in [(937,1303),(926,1080),(1686,1000),(2715,1000)]:
   excluded.append([p,year]);continue
  person=ranges.get((p,first))
  cat=0 if person else category(p,year,first)
  subj=person or byP.get(p,authors.get(n,''))
  if p in [1656,1657,302,1837,1838]:subj=''
  if p==341 and year==1909:subj='Абай'
  tail=t[end:]
  date=str(year)
  if person or (i<len(matches) and re.fullmatch(r'\s*[-–—]\s*',t[end:matches[i].start()])):
   other=matches[i];i+=1;end=other.end();date+='–'+other[0]
  elif m:=re.match(r'\s*[-–—]\s*(\d{2})(?!\d)',tail):
   date+='–'+str(year)[:2]+m[1];end+=m.end()
  elif re.match(r'[- ]жылдар',tail) and year%10==0:date+=' жылдар'
  left=max(0,start-155);right=min(len(t),end+175)
  sep=list(re.finditer(r'(?:[.!?]\s+(?=[А-ЯҚІӨҰҮҒӘШ\d«])|\n)',t[left:start]))
  if sep and start-left-sep[-1].end()>14:left+=sep[-1].end()
  last=re.search(r'[.!?]\s+(?=[А-ЯҚІӨҰҮҒӘШ\d«])|\n',t[end:right])
  if last and last.start()>24:right=end+last.start()+1
  if left>0 and t[left-1].isalpha() and t[left].isalpha():
   while left<start and t[left].isalpha():left+=1
  if right<len(t):
   while right<len(t) and t[right].isalpha():right+=1
  if p==1921:right=len(t)
  title=titles.get(p,'') if cat in (1,2) else ''
  if 2054<=p<=2071:
   title=' · '.join(re.findall('[«“]([^»”\\n]+)(?:[»”]|$)',t))
  if p==1872 and year not in [1864,1879]:title=''
  if p in [36,37,38,39] and cat!=0:subj='Абай'
  authorsHere=list(dict.fromkeys(x for x in [subj,life.get(p) if p in (30,36,37,38,39) and cat!=0 else None,'Әлкей Марғұлан' if n==76 else None] if x))
  events.append(dict(id=f'{p}-{start}',q=n,p=p,start=start,end=end,left=left,right=right,date=date,year=year,category=cat,authors=authorsHere,person=person or '',work=title,warning=warn(subj,p,cat,year)))
  assert year==int(t[start:start+4]) and left<=start<end<=right

for e in events:
 p=e['p'];y=e['year']
 if p==1629:
  e['warning']='Айтыстың жылы · 1852 / 1848. 1847 — айтысқа дейінгі оқиға.'
 if p in [963,966]:
  e['category']=4
  e['topic']='Көркем фильм' if y in [1924,1967] else 'Аударма'
  if y==1949:e['authors']=['Қалмақан Әбдіқадыров']
  if y==1929:e['authors']=['М.А. Салье']
 if p==1350 and y==1943:e['work']='Қарасай-Қази'
 if p==1607 and y in (1975,1990):e['work']='Ақиық · '+('қайта басылым' if y==1990 else 'жинақ')
 if p in (298,2254) and y==1940:e['authors']=['Абай','Қайым Мұхамедханов']
 if p in (320,2080):e['category']=5
 if p==1174 or p==1084:e['category']=2
 if p==1607 and y==1960:e['category']=3
 if p==927:e.update(category=1,work='Біржан — Сара · опера',authors=['М. Төлебаев'])
 if p in (385,818) and y==1778:e['warning']='Мәделінің өмір жылдары 1816–1888 деп берілген, басылымға 1778 жыл көрсетілген.'
 if p in (298,2254) and y==1950:e.update(work='Абай шәкірттері туралы',authors=['Абай','Мұхтар Әуезов'])
 if p==1350 and y==1924:e['work']='Мұрат ақынның сөздері'
 if p in (387,822) and y==1973 and 'Нақылдар' in P[p][e['start']:e['end']+40]:e['work']='Нақылдар'
 if p==2150:e['work']='Ыстықкөл сапарының күнделіктері'
 if p==2143:e['work']='Қырғыздар туралы жазбалар'
 if p==2146:e['work']='Манас · аударма және талдау'
 if p==2259 and y==1934:e['work']='Абай ақындығының айналасы'
 if p==1212 and y==1880:e['work']='Өсиетнама'
 if p==1367 and y in [1925,1986]:e['work']='Исатай-Махамбет' if y==1925 else 'Ішкі орда старшинасы Исатай Тайманұлы'
 if p==937 and y in [1908,1924,1927]:
  e['work']={1908:'Мұрат ақынның Ғұмар Қазы ұғлына айтқаны',1924:'Мұрат ақынның сөздері',1927:'Әдебиет тарихы'}[y]
 if p==30 and y==1905 and e['start']<300:e.update(category=2,work='Абай (Ибрагим) Құнанбайұлының өлеңдері')
 if p==926 and y==1898:e['work']='Біржан мен Сара айтысы'
 if p==1367 and y in [1986,1927]:e['category']=3
 if p==1872 and y<=1879:e['work']+=' · '+('бірінші рет' if y==1864 else 'екінші рет')
 if p in (1857,2331) and e['person']:e['authors']=[e['person']]
 if p==1921:e['work']=P[1922]
 if p==2059:e['work']='Онегиннің өлердегі сөзі'
 if p in (37,39,36,2126,2137,2124,2127,2129,2131,2133,2135,2138) and e['category']==3:
  e['work']=re.search('[«“]([^»”]+)',P[p][e['end']:])[1] if p>=2124 else {1913:'Абай – қазақтың бас ақыны',1908:'Ибраһим ибн Құнанбаев',1914:'Абай',1918:'Абайдың өнері һәм қызметі',1933:'Абай Құнанбайұлы. Өмірі мен шығармашылығы'}[y]
 if p in [2084,2094]:e['category']=4
 if p in [30,36,37,38,39] and e['person']:e['authors']=[e['person']]
 if p==278 and y==1915:e['authors']=['Албан Асан']
 if p==1629:e['authors'].append('Қатаған')
 if p==545 and y==1880:e['work']='Сарыарқа · жырлануы'
 if p==341 and y==1909:e['authors'].append('Тұрағұл')
 if p in (1921,1924):e['work']=P[1922]
 if p==937 and y==1924:e['authors'].append('Халел Досмұхамедұлы')
 if p==937 and y==1927:e['authors'].append('Мұхтар Әуезов')
 if p in [1686,2715] and y==1925:e['work']='Қазақ халқының 1000 әні'
 if p in [1688,2717]:e['work']='Қазақ композиторларының өмірі мен творчествосы'
 if p==1367 and y==1925:e['authors'].append('Халел Досмұхамедұлы')
 if p==2259 and y==1934:e['authors'].append('Мұхтар Әуезов')
 if p==341 and y==1934:e['authors']=['Тұрағұл']
for p,date in [(7,'70 жылдар'),(398,'90 жылдар'),(2265,'86 жыл'),(2277,'85 жыл')]:
 start=P[p].index(date)
 events.append(dict(id=f'{p}-{start}',q=owner[p],p=p,start=start,end=start+len(date),left=max(0,start-65),right=min(len(P[p]),start+160),date=date,year=0,category=3 if p==7 else 4,authors=[byP.get(p,authors.get(owner[p]))],person='',work='',warning=''))
# A profile is a subject index. Relations require a matching source fragment.
profiles=[]
def profile(name,qs,titles,studies=()):
 ids=list(map(int,qs.split()))
 def find(k):
  for n in ids:
   for b in Q[n-1]['originalBlocks']:
    if k.lower() in b['text'].lower():return b['paragraph']
  return 0
 refs=[]
 for k in titles.split('|'):
  p=find(k)
  if p:refs.append([k,p])
  else:
   n=next(n for n in ids if k in Q[n-1]['question'])
   refs.append([k,-n])
 research=[]
 for who,title,p in studies:
  assert title in P[p],title
  research.append([who,title,p])
 terms=[]
 for k in ['зар заман','сал-серілік','ағартушылық','сыншыл реализм','романтизм','назира','сатира','табиғат лирикасы','лирика','толғау','айтыс','дастан','поэма','эпос','әңгіме','аударма','теңеу','эпитет','метафора','кейіптеу','қайталау','аллитерация','ассонанс','ұйқас','портрет','символ','риторикалық сұрақ','гипербола','әсірелеу','буын','шумақ','тармақ']:
  p=find(k)
  if p:terms.append([k,p])
 profiles.append(dict(name=name,ids=ids,works=refs,research=research,terms=terms))
profile('Абай','16 18 20 29 63 64 69 70 89 90 62 65 66 67 68 74 2 6 61 81 82','Ескендір|Қалың елім, қазағым, қайран жұртым|Желсіз түнде жарық ай|Күз|Қыс|Жазғытұры|Қансонарда бүркітші шығады аңға|Бойы бұлғаң|Жүрегім менің|Болыс болдым, мінеки|Өлсем, орным қара жер|Масғұт|Алланың өзі де рас, сөзі де рас|отыз бесінші қара сөзі',[('Ахмет Байтұрсынұлы','Абай – қазақтың бас ақыны',36),('Міржақып Дулатұлы','Ибраһим ибн Құнанбаев',37),('Мұхтар Әуезов','Абайдың өнері һәм қызметі',39),('Мұхтар Әуезов','Абай Құнанбайұлы. Өмірі мен шығармашылығы',39),('Мұхтар Әуезов','Абай шәкірттері туралы',296),('Қайым Мұхамедханов','Абайдың ақын шәкірттері',298),('Мекемтас Мырзахметұлы','Мұхтар Әуезов және Абайтану проблемалары',1958)])
profile('Махамбет','43 88 44 42 3 41','Мен, мен, мен едім|Соғыс|Мінкен ер|Баймағамбет сұлтанға айтқаны|Исатай сөзі|Қайран Нарын',[('Халел Досмұхамедұлы','Исатай-Махамбет',1367),('Мұхтар Әуезов','Әдебиетің тарихы',1367)])
profile('Мұрат','10 39 40 22','Сарыарқа|Үш қиян|Қарасай-Қази',[('Халел Досмұхамедұлы','Мұрат ақынның сөздері',937),('Мұхтар Әуезов','Әдебиет тарихы',937)])
profile('Шоқан','72 75 77 80 71 73 78 79 31 76','Қырғыздар туралы жазбалар|Қазақ шежіресі|Ыстықкөл сапарының күнделіктері|Алтышаһардың',[('Әлкей Марғұлан',re.search('[«“]([^»”]+)',P[p])[1],p) for p in [2124,2126,2127,2129,2131,2133,2135,2137,2138]])
profile('Ыбырай','58 59 28 60 14 19 27 57 86','Қазақ хрестоматиясы|Асыл шөп|Мұсылманшылық тұтқасы|Қазақтарға орыс тілін үйретудің бастауыш құралы')
profile('Шортанбай','37 38 12','Зар заман|Бала зары|Заман ақыр')
profile('Дулат','33 34 35 36','Өсиетнама|Еспембет|Бараққа|Кенесбайға|Ешенге|Сүлейменге')
profile('Майлықожа','7 46','Ер көгерер дұғамен|Жолдас болсаң жақсымен|Ахмет төреге')
profile('Құлыншақ','5','Көлбайға|Шырын-Шекер|Оңдыбайға|Майлыға')
profile('Шернияз','15','Па, шіркін, Исатайдай сабаз тумас|Исатай ел еркесі, ел серкесі')
profile('Ақан сері','54 9','Құлагер|Жүсіп төреге|Ақ көйлек|Аужар|Алтыбасар')
profile('Жаяу Мұса','55','Ақ сиса|Сұрша қыз|Хаулау',[('А.Жұбанов','Қазақ композиторларының өмірі мен творчествосы',1688)])
profile('Біржан','53 21 47','Жанбота|Жамбас сипар|Ләйлім шырақ|Біржан-Сара')
profile('Алмажан','23','Жетім қыз')
profile('Шөже','25','Дәукейге|Домбыра шыққан тыңқылдан|Бәйтікті мақтағаны')
profile('Сүйінбай','49 50','Қасымға|Жетісу билеріне|Қатағанмен айтысы')
profile('Базар','26','Мақпал-Сегіз|Айна-тарақ|Әмина қыз')
profile('Көкбай','82','Абай – ақындардың ұстазы|Семейге Абай келсе, бізге думан',[('М.Әуезов','Абай ақындығының айналасы',2259)])
profile('Сегіз сері','11','Гауһартас|Мақпал|Қарлығаш|Әйкен-ай')
profile('Халел Досмұхамедұлы','13','Аламан')
profile('Тайыр Жомартбаев','6','Балаларға жеміс')
profiles[-1]['terms']=[]
for a in profiles:
 if a['name']=='Абай':
  for p in range(2054,2072):
   for title in re.findall('[«“]([^»”]+)[»”]',P[p]):
    if title!='Евгений Онегин' and not any(title==x[0] for x in a['works']):a['works'].append([title,p])
 for name,p in a['terms']+a['works']:
  assert name.lower() in (P[p] if p>0 else Q[-p-1]['question']).lower()
write('data/relations.json',profiles)
write('data/dates.json',events)
for e in events:
 t=P[e['p']]
 assert owner[e['p']]==e['q'] and t[e['start']:e['end']].startswith(str(e['year']) if e['year'] else e['date'])
assert len({e['id'] for e in events})==len(events)
for p,t in P.items():
 for m in re.finditer(r'(?<!\d)[12]\d{3}(?!\d)',t):
  assert [p,int(m[0])] in excluded or any(e['p']==p and e['start']<=m.start()<e['end'] for e in events)
for a in profiles:
 for who,title,p in a['research']:assert title in P[p]
write('dates-report.json',dict(answersScanned=len(Q),entries=len(events),byCategory=Counter(e['category'] for e in events),excludedNonDates=excluded,sourceOffsetsChecked=True,profiles=len(profiles),warnings=sum(bool(e['warning']) for e in events)))

