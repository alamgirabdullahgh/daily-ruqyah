# ব্যবহার: python3 matte.py <ভিডিও> <rvm.onnx> <শুরু-সেকেন্ড> <দৈর্ঘ্য> <out.mp4>  (মডেল: RobustVideoMatting v1.0.0 rvm_mobilenetv3_fp32.onnx)
import sys,subprocess,numpy as np,onnxruntime as ort
src,model,a,d,out=sys.argv[1:]
W,H=478,850
dec=subprocess.Popen(['ffmpeg','-v','error','-ss',a,'-i',src,'-t',d,'-vf','fps=30','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
s=ort.InferenceSession(model,providers=['CPUExecutionProvider'])
rec=[np.zeros((1,1,1,1),np.float32)]*4; ratio=np.array([0.5],np.float32)
while True:
    raw=dec.stdout.read(W*H*3)
    if len(raw)<W*H*3: break
    x=np.frombuffer(raw,np.uint8).reshape(H,W,3).transpose(2,0,1)[None].astype(np.float32)/255
    o=s.run(None,{'src':x,'r1i':rec[0],'r2i':rec[1],'r3i':rec[2],'r4i':rec[3],'downsample_ratio':ratio})
    rec=o[2:]; enc.stdin.write((o[1][0,0]*255).astype(np.uint8).tobytes())
enc.stdin.close(); enc.wait()
