export type FieldNote = { id: string; title: string; body: string };
export type PollenLink = { from: string; to: string };
export type Notebook = { notes: FieldNote[]; links: PollenLink[] };

export const starterBook: Notebook = {
  notes: [
    { id:"sketch", title:"A morning walk", body:"The footpath was bright with poppies after last night’s rain. Come back with a sketchbook." },
    { id:"colour", title:"Vermilion", body:"A warm red runs through the field sketches. Look for it again in the pigment collection." },
    { id:"seed", title:"Paper-thin petals", body:"Poppy petals open with their creases intact. The folds still show where each bud held them." },
  ],
  links: [{ from:"sketch", to:"seed" }],
};

const key="folia.herbarium.v1";
const change="folia-notebook-change";
const initial=JSON.stringify(starterBook);
let temporary: string | undefined;
export const initialSnapshot=()=>initial;
export function notebookSnapshot() {
  if(temporary!==undefined) return temporary;
  try { return window.localStorage.getItem(key) ?? initial; }
  catch { return initial; }
}

export function decodeBook(raw:string): Notebook {
  try {
    const parsed=JSON.parse(raw);
    if(!Array.isArray(parsed?.notes) || !Array.isArray(parsed?.links)) return starterBook;
    const ids=new Set<string>();
    const notes=parsed.notes.filter((n:FieldNote)=>{
      if(!n || typeof n.id!=="string" || ids.has(n.id) || typeof n.title!=="string" || !n.title.trim() || typeof n.body!=="string") return false;
      ids.add(n.id);return true;
    });
    if(!notes.length) return starterBook;
    return {notes,links:parsed.links.filter((e:PollenLink)=>e && ids.has(e.from) && ids.has(e.to) && e.from!==e.to)};
  } catch { return starterBook; }
}

export function subscribeNotebook(update:()=>void) {
  const storage=(event:StorageEvent)=>{if(event.key===key || event.key===null){temporary=undefined;update();}};
  window.addEventListener("storage",storage);window.addEventListener(change,update);
  return ()=>{window.removeEventListener("storage",storage);window.removeEventListener(change,update);};
}

export function saveNotebook(book:Notebook) {
  const value=JSON.stringify(book);
  let persisted=true;
  try { window.localStorage.setItem(key,value);temporary=undefined; }
  catch { temporary=value;persisted=false; }
  window.dispatchEvent(new Event(change));
  return persisted;
}

export const linked = (links:PollenLink[],from:string,to:string) =>
  links.some(e=>(e.from===from && e.to===to) || (e.to===from && e.from===to));

export function plotNote(index:number,height:number) {
  const right=index%2===1;
  const row=Math.floor(index/2);
  const y=height-122-row*113-(right?37:0);
  const x=(right?445:166)+Math.sin(index*1.8)*17;
  const baseY=y+66;
  const baseX=trunkX(baseY,height);
  const sign=right?1:-1;
  const midX=(baseX+x)/2 + sign*3, midY=y+43;
  const d=`M${baseX} ${baseY} Q${baseX+23*sign} ${baseY-21} ${midX} ${midY} T${x} ${y}`;
  return {x,y,d,midX,midY,sign};
}

export function trunkX(y:number,height:number) {
  return 306 + 15*Math.sin((height-42-y)/84) + 4*Math.sin((height-42-y)/39);
}
export function trunkPath(height:number) {
  const top=34, bottom=height-44, steps=Math.ceil((bottom-top)/6);
  return Array.from({length:steps+1},(_,i)=>{
    const y=bottom-(bottom-top)*i/steps;
    return `${i?"L":"M"}${trunkX(y,height).toFixed(2)} ${y.toFixed(2)}`;
  }).join("");
}
