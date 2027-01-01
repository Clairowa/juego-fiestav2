import {readFileSync} from 'node:fs';
import {validar} from '../js/content-schema.js?v=20.2.0';
const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const {modos}=read('data/games.json');
let total=0;
const errors=[];
for(const modo of modos.filter(m=>m.estado==='disponible'&&m.id!=='fiesta-cards'&&!m.sinMazo)){
  if(!modo.contenido?.length)errors.push('Sin contenido: '+modo.id);
  const ids=new Set();
  for(const file of modo.contenido||[]){
    const path='data/content/'+modo.id+'/'+file;
    const json=read(path);
    errors.push(...validar(json,modo.id,path));
    for(const item of json.items||[]){
      if(ids.has(item.id))errors.push('ID duplicado entre archivos: '+modo.id+'/'+item.id);
      ids.add(item.id);
      if(item.active)total++;
    }
  }
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('Contenido válido: '+total+' ítems activos.');
