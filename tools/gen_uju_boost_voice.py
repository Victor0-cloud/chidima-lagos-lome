# Generates Uju's four Turbo/Nitro cheer clips with the same Microsoft Neural voice as the rest of the cast (en-NG-EzinneNeural).
import asyncio, hashlib, json, subprocess, sys
import edge_tts
LINES=["Woooohoooo! Let's go!","Yeah! More speed!","Chidima, faster!","That was amazing!"]
OUT="/workspace/chidima/src-repo/public/audio/voices"
async def main():
    res={}
    for line in LINES:
        h=hashlib.sha1(("uju-boost|"+line).encode()).hexdigest()[:12]
        tmp=f"/tmp/{h}.raw.mp3"
        for attempt in range(4):
            try:
                await edge_tts.Communicate(line, "en-NG-EzinneNeural", rate="+8%", pitch="+8Hz").save(tmp); break
            except Exception as e:
                print("retry",e); await asyncio.sleep(2)
        subprocess.run(["ffmpeg","-v","error","-y","-i",tmp,"-ac","1","-ar","24000","-b:a","96k",f"{OUT}/{h}.mp3"],check=True)
        res[line]=h+".mp3"
    print(json.dumps(res,indent=1))
asyncio.run(main())
