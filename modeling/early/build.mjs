import {build} from 'esbuild'
import fs from 'node:fs'
const code=(await build({entryPoints:['viewer.js'],bundle:true,minify:true,write:false,legalComments:'inline'})).outputFiles[0].text
const notice=['LICENSE-Westlake.txt','LICENSE-Three.txt'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
fs.writeFileSync('Nanyue.html',fs.readFileSync('index.html','utf8').replace('/*BUNDLE*/',()=> '/*\n'+notice+'*/\n'+code.replaceAll('</script','<\\/script')))

