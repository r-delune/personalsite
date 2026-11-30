# Analyzes mix.
"""Analyse exact delivered audio, without copying source media into the repo."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import tempfile
import sys
import numpy as np
sys.path.insert(0, str(Path(__file__).parent / "mixes"))
from detect_cues import detect_cues, VERSION
from transients import detect_onsets

def analyse(source, slug, output, track_count=None):
    with source.open("rb") as file: sha=hashlib.file_digest(file,"sha256").hexdigest()
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(source)],text=True).strip())
    # File-backed PCM bounds memory even for multi-hour mixes. Temporary media
    # stays outside the checkout and is removed after analysis.
    with tempfile.TemporaryDirectory(prefix="mix-analysis-") as temp:
        pcm=Path(temp)/"mono.f32"
        subprocess.run(["ffmpeg","-v","error","-i",str(source),"-ac","1","-ar","16000","-f","f32le",str(pcm)],check=True)
        samples=np.memmap(pcm,dtype="<f4",mode="r")
        decoded=len(samples)/16000
        if abs(decoded-duration)>.5: raise ValueError(f"Probe/full-decode duration mismatch: {duration:.3f}s vs {decoded:.3f}s")
        def normal(values):
            return np.round(np.asarray(values)/max(float(np.max(values)),1e-10),3).tolist()
        edges=np.linspace(0,len(samples),2001).astype(int); peak=[]; rms=[]
        for start,end in zip(edges[:-1],edges[1:]):
            chunk=np.asarray(samples[start:max(start+1,end)],dtype=float)
            peak.append(np.max(np.abs(chunk))); rms.append(np.sqrt(np.mean(chunk*chunk)))
        count=math.ceil(duration*4); hop=4000
        features={k:np.zeros(count) for k in ["energy","low","mid","high"]}
        timbre=np.zeros((count,12)); frequencies=np.fft.rfftfreq(2048,1/16000); window=np.hanning(2048)
        masks={k:(frequencies>=lo)&(frequencies<hi) for k,lo,hi in [("low",30,150),("mid",150,2000),("high",2000,7500)]}
        mel_edges=np.geomspace(30,7800,13)
        mel_masks=[(frequencies>=a)&(frequencies<b) for a,b in zip(mel_edges[:-1],mel_edges[1:])]
        for i in range(count):
            chunk=np.asarray(samples[i*hop:(i+1)*hop],dtype=float)
            if not len(chunk): continue
            features["energy"][i]=np.sqrt(np.mean(chunk*chunk))
            start=max(0,(len(chunk)-2048)//2); frame=chunk[start:start+2048]
            frame=np.pad(frame,(0,2048-len(frame))); power=np.abs(np.fft.rfft(frame*window))**2
            for band,mask in masks.items(): features[band][i]=np.sqrt(np.mean(power[mask]))
            energies=np.array([np.mean(power[mask]) for mask in mel_masks])
            timbre[i]=np.log1p(energies/max(float(energies.mean()),1e-10))
        data={}
        for band,values in features.items():
            db=20*np.log10(np.maximum(values,1e-10)); lo,hi=np.percentile(db,[2,99.5])
            data[band]=np.rint(np.clip((db-lo)/max(hi-lo,1e-6),0,1)*255).astype(int).tolist()
        matrix=np.column_stack([np.array(data[k])/255 for k in features]+[timbre])
        suggestions=detect_cues(matrix,duration,track_count)
        peaks={"version":2,"duration":duration,"length":2000,"peak":normal(peak),"rms":normal(rms),"sourceSha256":sha}
        score={"version":1,"rateHz":4,"duration":duration,"bands":list(features),"data":data,
               "boundaries":[c["at"] for c in suggestions],"sourceSha256":sha,"generator":VERSION,
               "onsets":detect_onsets(samples)}
        cue_file={"version":1,"duration":duration,"sourceSha256":sha,"detector":VERSION,"trackCount":track_count,"cues":suggestions}
        output.mkdir(parents=True,exist_ok=True); base=f"{slug}.{sha[:8]}"
        for suffix,value in [("peaks",peaks),("score",score),("cue-suggestions",cue_file)]:
            (output/f"{base}.{suffix}.json").write_text(json.dumps(value,separators=(",",":"))+"\n")
        # Keep richer offline features in staging, not in the playback score.
        np.savez_compressed(output/f"{base}.features.npz",features=matrix,duration=duration,rate_hz=4)
        del samples
    return {"sourceSha256":sha,"duration":duration,"decodedDuration":decoded,"bytes":source.stat().st_size,
            "peaks":f"/data/{base}.peaks.json","score":f"/data/{base}.score.json",
            "cueSuggestions":f"/data/{base}.cue-suggestions.json","base":base,"suggestions":suggestions}

if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("source",type=Path);p.add_argument("--slug",required=True)
    p.add_argument("--output",type=Path,default=Path("public/data"));p.add_argument("--track-count",type=int)
    args=p.parse_args()
    if not args.slug or any(c not in "abcdefghijklmnopqrstuvwxyz0123456789-" for c in args.slug): p.error("Invalid slug")
    print(json.dumps(analyse(args.source,args.slug,args.output,args.track_count),indent=2))
