import math, random
A='23456789BCDFGHJKLMNPQRSTVWXY'; N=28
# finest (11-char) grid: rows = 28^4*4^3, cols = 28^4*7^3
R11=N**4*64; C11=N**4*343
LAT_D=1_800_000_000; LON_D=3_600_000_000
gR=math.gcd(R11,LAT_D); gC=math.gcd(C11,LON_D)
RN,RD=R11//gR,LAT_D//gR; CN,CD=C11//gC,LON_D//gC
LENS=(2,4,6,8,9,10,11)
def q7(x): return math.floor(x*1e7+0.5)
def rowcol(lat,lon):
    if not(math.isfinite(lat) and math.isfinite(lon)): raise ValueError
    la=min(max(q7(lat),-900_000_000),900_000_000)+900_000_000
    lo=(q7(lon)+1_800_000_000)%3_600_000_000
    r=min(la*RN//RD,R11-1); c=lo*CN//CD
    return r,c,la,lo
def encode(lat,lon,L=10):
    assert L in LENS
    r,c,_,_=rowcol(lat,lon)
    g=[]
    for _ in range(3): g.insert(0,(r%4)*7+c%7); r//=4; c//=7
    pr=[];pc=[]
    for _ in range(4): pr.insert(0,r%N); pc.insert(0,c%N); r//=N; c//=N
    s=''.join(A[pr[i]]+A[pc[i]] for i in range(4))+''.join(A[x] for x in g)
    return s[:L]
def decode(code):
    s=code.replace(' ','').upper()
    if len(s) not in LENS or any(ch not in A for ch in s): raise ValueError(code)
    r=c=0; nr=nc=1
    for i in range(0,min(len(s),8),2):
        r=r*N+A.index(s[i]); c=c*N+A.index(s[i+1]); nr*=N; nc*=N
    for ch in s[8:]:
        v=A.index(ch); r=r*4+v//7; c=c*7+v%7; nr*=4; nc*=7
    S=-90+r*180/nr; W=-180+c*360/nc; Nn=S+180/nr; E=W+360/nc
    lat0=(S+Nn)/2
    return dict(code=s,len=len(s),south=S,west=W,north=Nn,east=E,clat=lat0,clon=(W+E)/2,
                h_m=(Nn-S)*111320,w_m=(E-W)*111320*math.cos(math.radians(lat0)))
if __name__=='__main__':
    print('RN/RD',RN,RD,'CN/CD',CN,CD,'max num',900_000_000*2*RN,3_600_000_000*CN,2**53)
    # tests
    random.seed(1); n=0
    for _ in range(200000):
        la=random.uniform(-90,90); lo=random.uniform(-180,180)
        for L in LENS:
            d=decode(encode(la,lo,L))
            assert d['south']-5.1e-8<=la<=d['north']+5.1e-8 and d['west']-5.1e-8<=lo<=d['east']+5.1e-8,(la,lo,L)
            assert encode(d['clat'],d['clon'],L)==encode(la,lo,L)
        n+=1
    # prefix property
    c11=encode(2.0469,45.3182,11)
    assert all(encode(2.0469,45.3182,L)==c11[:L] for L in LENS)
    # uniqueness on a dense Somalia patch
    seen={}
    for i in range(300):
        for j in range(300):
            d=decode(encode(2.04+i*1e-5,45.31+j*1e-5))
            seen[d['code']]=(d['south'],d['west'])
    assert len(set(seen.values()))==len(seen)
    # edges
    for la,lo in [(90,0),(-90,0),(0,180),(0,-180),(0,540),(89.9999999,179.9999999)]: print(la,lo,encode(la,lo))
    for bad in ['ABC','JMBJWPMFL0','JMBJWPM','']:
        try: decode(bad); print('ACCEPTED',bad)
        except ValueError: pass
    print('ok',n)
    for name,la,lo in [('Mogadishu',2.0469,45.3182),('Hargeisa',9.56,44.065),('Kismaayo',-0.3582,42.5454),('Equator/0',0,0)]:
        r,c,lq,loq=rowcol(la,lo); d=decode(encode(la,lo))
        print(name,la,lo,'lat_q',lq,'lon_q',loq,'row11',r,'col11',c,encode(la,lo,11),d)
