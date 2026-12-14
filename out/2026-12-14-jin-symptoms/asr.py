import sherpa_onnx,soundfile as sf
d='sherpa-onnx-whisper-turbo/turbo-'
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',language='bn',num_threads=1,tail_paddings=800)
a,sr=sf.read('a.wav',dtype='float32')
cuts=[0.2,9.6,14.05,21.5,29.2,35.8,42.3,49.5,56.8,64.0,71,78.0,83.8,89.0,94.2,98.9]
for s,e in zip(cuts,cuts[1:]):
    st=r.create_stream(); st.set_option('max_tokens_per_second','25'); st.accept_waveform(sr,a[int(s*sr):int(e*sr)]); r.decode_stream(st)
    print(s,e,st.result.text,flush=True)
