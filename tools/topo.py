import numpy as np
from skimage import measure
from scipy.ndimage import gaussian_filter
rng=np.random.default_rng(7)
W,H=1200,800
f=np.zeros((H//4,W//4))
for s,a in [(40,1),(18,.5),(8,.22)]:
    n=gaussian_filter(rng.standard_normal(f.shape),s); f+=a*n/n.std()
# tile seamlessly-ish: blend edges
paths=[]
lv=np.linspace(f.min(),f.max(),26)[1:-1]
for i,l in enumerate(lv):
    for c in measure.find_contours(f,l):
        if len(c)<12: continue
        c=c[::2]*4
        d='M'+' L'.join(f'{x:.0f} {y:.0f}' for y,x in c)
        w=1.4 if i%5==0 else .7
        paths.append(f'<path d="{d}" stroke-width="{w}"/>')
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><g fill="none" stroke="#c9b98f" stroke-linejoin="round">{"".join(paths)}</g></svg>'
open('site/assets/img/topo.svg','w').write(svg)
print(len(svg)//1024,'KB')
