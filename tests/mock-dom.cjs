class Elem {
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.dataset={};this.className='';this.textContent='';this.disabled=false;this.handlers={};this.parentNode=null;this.classList={add:(...c)=>{this.className=(this.className+' '+c.join(' ')).trim()},remove:(...c)=>{this.className=this.className.split(' ').filter(x=>!c.includes(x)).join(' ')},contains:c=>this.className.split(' ').includes(c)};}
 appendChild(x){x.parentNode=this;this.children.push(x);return x}
 addEventListener(n,f){this.handlers[n]=f}
 querySelectorAll(sel){return this.children.filter(x=>sel.includes('.piece')&&x.className.includes('piece')||sel.includes('.base')&&x.className.includes('base'))}
 querySelector(sel){if(sel.startsWith('.base-yard'))return new Elem('base-yard');return null}
 closest(sel){return sel==='.cell'?this.cell||this:null}
 getBoundingClientRect(){return {left:0,top:0,width:300,height:300,right:300,bottom:300}}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this)}
}
function makeHarness(){const els={};for(const id of ['board','turnName','turnEmoji','die','dieStage','diceCube','roll','status','players','new','sound'])els['#'+id]=new Elem();Object.defineProperty(els['#board'],'innerHTML',{set(){this.children=[]},get(){return ''}});const ctx={document:{querySelector:s=>els[s],createElement:t=>new Elem(t)},window:{},localStorage:{getItem:()=>null,setItem:()=>{}},navigator:{serviceWorker:{register:()=>Promise.resolve()}},setTimeout:fn=>{fn();return 0},setInterval:()=>1,clearInterval:()=>{},Math,console};return {els,ctx,Elem}}
module.exports={Elem,makeHarness};
