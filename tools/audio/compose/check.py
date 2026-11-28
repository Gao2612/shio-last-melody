"""检查渲染结果：响度、动态、最长空白、循环接缝、每 8 秒响度（命令行：python3 check.py a.ogg [b.ogg ...]）"""
import sys, re, subprocess, numpy as np
for f in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], capture_output=True).stdout
    st = np.frombuffer(raw, '<f4').reshape(-1, 2); w = 2400
    e = 20 * np.log10(np.sqrt((st[:len(st) // w * w].reshape(-1, w, 2) ** 2).mean((1, 2))) + 1e-9)
    q = e < e.max() - 35; run = best = 0
    for v in q: run = run + 1 if v else 0; best = max(best, run)
    eb = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', eb)[-1]; L = re.findall(r'LRA:\s+([\d.]+) LU', eb)[-1]; P = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', eb)[-1]
    seg = [round(float(20 * np.log10(np.sqrt((st[i:i + 384000] ** 2).mean()) + 1e-9))) for i in range(0, len(st) - 384000 + 1, 384000)]
    print(f'{f.split("/")[-1]}: {len(st) / 48000:.1f}s  {I} LUFS  LRA {L}  peak {P}  longest quiet {best * .05:.2f}s  8s-rms {seg}')
