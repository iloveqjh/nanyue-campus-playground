"""Stack 64 synchronized game frames into a single decoder for the wipe."""
from pathlib import Path
import subprocess
from imageio_ffmpeg import get_ffmpeg_exe
p=Path(__file__).resolve().parents[1]
inputs=[]
for folder in ('walk-base','film-src'):
    inputs+=['-framerate','30','-start_number','192','-i',str(p/'qa'/folder/'%05d.jpg')]
part='crop=1600:900,scale=1280:720:flags=lanczos:out_color_matrix=bt709'
subprocess.run([get_ffmpeg_exe(),'-y','-loglevel','error',*inputs,'-frames:v','64','-filter_complex',
    '[0:v]'+part+'[a];[1:v]'+part+'[b];[a][b]vstack=inputs=2','-an',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p',
    '-c:v','libx264','-preset','medium','-crf','22','-movflags','+faststart',p/'sources/compare/stride.mp4'],check=True)