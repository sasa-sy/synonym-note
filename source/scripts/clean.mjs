// 만든 파일은 저장소 맨 위에 둔다(GitHub Pages가 거기를 보여 준다). 예전에 만든 것만 지운다.
import { readdirSync, rmSync } from 'node:fs'
for (const f of ['assets', 'index.html', 'sw.js', 'manifest.webmanifest', ...readdirSync('..').filter((f) => f.startsWith('workbox-'))]) rmSync(`../${f}`, { recursive: true, force: true })
