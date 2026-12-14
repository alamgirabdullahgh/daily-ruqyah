# পরিমিত SFX (সুর নয়): ট্রানজিশনে whoosh, কার্ডে pop, শুরুতে হিট; সব নিজে সংশ্লেষিত
import numpy as np,wave,ast,re
sr=48000; a=np.zeros(int(104*sr),np.float32); rng=np.random.default_rng(1)
src=open('mi/work/2026-12-14-jin-v2/r2.py').read()
C=ast.literal_eval(src[src.index('C=[(')+2:src.index(')]\ndef box')+2])
def add(t,x):
    i=max(0,int(t*sr)); x=x[:len(a)-i]; a[i:i+len(x)]+=x
def whoosh():
    n=int(.45*sr); x=rng.standard_normal(n).astype(np.float32)
    x=np.convolve(x,np.ones(12)/12,'same'); return (x*np.sin(np.linspace(0,np.pi,n))**3*0.32).astype(np.float32)
def pop():
    t=np.arange(int(.12*sr))/sr; return (0.12*np.sin(2*np.pi*(520*t+900*t*t))*np.exp(-t*38)).astype(np.float32)
def hit():
    t=np.arange(int(.7*sr))/sr; return (0.35*np.sin(2*np.pi*(70*t-18*t*t))*np.exp(-t*6)).astype(np.float32)
add(0.15,hit())
for c in C[1:]:
    add(c[0]-0.22,whoosh()) if c[2]=='sec' else add(c[0]+0.05,pop())
add(98.55,whoosh()); add(98.8,hit())
w=wave.open('sfx.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(a,-1,1)*32767).astype(np.int16).tobytes()); w.close()
