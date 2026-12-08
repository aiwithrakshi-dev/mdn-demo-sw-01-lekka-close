// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import fs from 'node:fs';
import path from 'node:path';
const roots=['client/src/index.css','client/src/styles','client/src/app','client/src/features','client/src/motion','client/src/three','client/src/components/ui/lekka.tsx','client/src/components/ui/data-table.tsx'];
const failures=[];
const walk=(entry)=>fs.statSync(entry).isDirectory()?fs.readdirSync(entry,{withFileTypes:true}).flatMap(e=>walk(path.join(entry,e.name))):[entry];
for(const file of roots.filter(fs.existsSync).flatMap(walk).filter(f=>/\.(css|tsx?|jsx?)$/.test(f))){
 if(file.endsWith('styles/tokens.css'))continue;
 const source=fs.readFileSync(file,'utf8');
 const lines=source.split('\n');
 lines.forEach((line,i)=>{
  if(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl)a?\(/.test(line))failures.push(`${file}:${i+1}: colour literal outside tokens.css`);
  if(/font-size\s*:\s*[0-9.]+px|fontSize\s*:\s*['"][0-9.]+px/.test(line))failures.push(`${file}:${i+1}: pixel font size outside tokens.css`);
  if(/(?:bg|text|border|ring|fill|stroke)-\[\s*(?:#|(?:rgb|hsl)a?\()/i.test(line))failures.push(`${file}:${i+1}: arbitrary Tailwind colour value`);
 });
 if(/gsap\.(?:to|from|fromTo)\(/.test(source)&&!/motion\/tokens|from ['"]\.\/tokens/.test(source))failures.push(`${file}: motion does not import shared motion tokens`);
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log(`Design token lint passed across ${roots.length} first-party product source groups.`);
