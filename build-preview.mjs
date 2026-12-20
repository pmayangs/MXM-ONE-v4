import {readFile, writeFile} from 'node:fs/promises';

const workspace=new URL('../public/workspace/',import.meta.url);
const read=name=>readFile(new URL(name,workspace),'utf8');
const modules=['booking','model','ui','booking-view','views','forms','app'];
const chunks=await Promise.all(modules.map(async name=>{
  const source=await read(name+'.js');
  const exported=[...source.matchAll(/^export (?:const|function|async function) (\w+)/gm)].map(match=>match[1]);
  const body=source.replace(/^import \{([^}]+)\} from '\.\/([^']+)\.js';$/gm,
    (_, bindings, dependency)=>'const {'+bindings+'}=modules['+JSON.stringify(dependency)+'];')
    .replace(/^export /gm,'');
  return name==='app' ? 'await (async()=>{\n'+body+'\n})();'
    : 'modules['+JSON.stringify(name)+']=(()=>{\n'+body+'\nreturn {'+exported.join(',')+'};\n})();';
}));
const style=await read('style.css');
const html=(await read('index.html'))
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="./app.js"></script>',
    ()=>'<script type="module">\nconst modules={};\n'+chunks.join('\n')+'\n</script>');
await writeFile(new URL('../MXM-ONE-Preview.html',import.meta.url),html);
