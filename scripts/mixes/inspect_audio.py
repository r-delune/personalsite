# Provides inspect audio tooling.
"""Count all decoded full-rate float samples, including overs, in bounded memory."""
import json
import subprocess
import sys
import numpy as np
info=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","a:0","-show_entries","stream=sample_rate,channels","-of","json",sys.argv[1]],text=True))["streams"][0]
process=subprocess.Popen(["ffmpeg","-v","error","-i",sys.argv[1],"-f","f32le","-"],stdout=subprocess.PIPE)
count=overs=0; tail=b""
while True:
    block=process.stdout.read(1024*1024)
    if not block: break
    block=tail+block; n=len(block)//4*4; values=np.frombuffer(block[:n],dtype="<f4");tail=block[n:]
    if not np.isfinite(values).all(): process.kill(); raise ValueError("Non-finite decoded audio")
    count+=len(values);overs+=int(np.count_nonzero(np.abs(values)>1))
if process.wait(): raise RuntimeError("Full decode failed")
print(json.dumps({"decodedDuration":count/int(info["sample_rate"])/int(info["channels"]),"overs":overs}))
