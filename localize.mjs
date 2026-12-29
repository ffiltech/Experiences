import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {tokenizer} from 'acorn';
import {transformSync} from 'esbuild';
const dictionary=JSON.parse(read('src/en.json'));
const errors=JSON.parse(read('src/errors.en.json'));
const used=new Set();
const pattern=Object.keys(dictionary).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
const phrases=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+pattern+')(?![\\p{L}\\p{N}_])','gu');
function translate(source){
 return source.replace(phrases,key=>{used.add(key);return dictionary[key]});
}
// Translations are limited to static UI literals. Never walk or rewrite user data.
function english(source){
 let result='', pos=0;
 for(const {start,end,type} of tokenizer(source,{ecmaVersion:'latest'})){
  if(!['string','template'].includes(type.label))continue;
  result+=source.slice(pos,start)+translate(source.slice(start,end));
  pos=end;
 }
 return result+source.slice(pos);
}
const js=['core','demo','views','components','forms','details','timeline','maps','preferences','router'].map(name=>read('src/'+name+'.js','utf8')).join('\n');
const enErrors=`function localError(text){
 if(!text)return "";
 const errors=${JSON.stringify(errors)};
 if(Object.hasOwn(errors,text))return errors[text];
 const prefix=Object.keys(errors).find(k=>k.endsWith(" ")&&text.startsWith(k));
 return prefix?errors[prefix]+": "+text.slice(prefix.length):"Unable to complete this action.";
}`;
function bundle(file,source){
 write('dist/public/assets/'+file,transformSync(source,{minify:true,target:'es2020'}).code);
}
bundle('site.js',js+'\nfunction localError(message){return message}');
const localized=english(js);
write('.compiled/english.js',localized);
bundle('site.en.js',localized+'\n'+enErrors);
const html=read('dist/public/index.html','utf8');
const page=translate(html).replace('lang="it"','lang="en"').replace('assets/site.js?', 'assets/site.en.js?').replace('aria-label="EN · English" lang="en">EN','aria-label="IT · Italiano" lang="it">IT');
if(!page.includes('>IT</button>'))throw Error('Missing language control');
write('dist/public/en.html',page);
write('.compiled/unused.json',JSON.stringify(Object.keys(dictionary).filter(k=>!used.has(k))));
