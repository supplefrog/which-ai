"use client";

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { fontVarsClass } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import { clamp, leafGeometry, noise, petalGeometry, rootDrawing, series } from "./iter4-botany";
import s from "./IterationFour.module.css";
import { decodeBook, initialSnapshot, linked, notebookSnapshot, plotNote, saveNotebook, subscribeNotebook, trunkPath, trunkX, type Notebook } from "./iter4-garden";

function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
    <g transform={down ? "rotate(90 10 10)" : undefined} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10h13m-5.5-5.5L16 10l-5.5 5.5" />
    </g>
  </svg>;
}

function PrinterMark() {
  return <svg className={s.mark} aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round">
    <path d="M9 39C19 37 23 31 27 20m-6 13C16 33 9 29 6 21c8 1 14 5 15 12Zm3-6c7 .7 14-4 18-10-9 .2-15 3-18 10Z" />
    <path d="M27 20C18 20 13 15 12 8c4-1 7 1 10 3C21 7 22 3 25 2c4 1 6 5 7 9 4-4 8-4 11-2-1 7-6 12-16 11Z" fill="currentColor" />
    <path d="M17 11c3 4 6 6 9 7m-.8-12c.6 5 2 9 3 11m8-5-5 6" stroke="var(--paper)" strokeWidth=".95"/>
    <path d="m10 24 10 8m8-7 10-6M8 42c5-1 12-5 15-9"/>
  </svg>;
}

function Petal({ width, height, seed, angle, paint }: { width: number; height: number; seed: number; angle: number; paint: string }) {
  const p = petalGeometry(width,height,seed);
  return <g transform={`rotate(${angle})`}>
    <path d={p.contour} fill={`url(#folia-${paint})`} stroke="#723b2c" strokeWidth=".8" strokeLinejoin="round" />
    {p.folds.map((d,i) => <path key={i} d={d} fill={i % 3 === 0 ? "#ffdc9a" : "#8e3425"} opacity={i%3 === 0 ? ".38" : ".18"}/>)}
    <path d={p.contour} fill="url(#folia-bleed)"/>
    {p.veins.map((d,i) => <path key={i} d={d} fill="none" stroke={i%4 === 0 ? "#ffe7ab" : "#81392b"} strokeWidth={i%5 === 0 ? ".83" : ".52"} opacity={i%4 === 0 ? ".75" : ".57"}/>)}
    <path d={p.contour} fill="url(#folia-pigment)" opacity=".35"/>
    <path d={p.blotch} fill="#713b2c" opacity=".75"/>
    <path d={p.rim} fill="none" stroke="#f7bf83" opacity=".84" strokeWidth="1.1"/>
  </g>;
}

function Stamens() {
  return <g>
    <ellipse rx="18.5" ry="12.5" fill="#383a23"/>
    {series(84).map(i => {
      const theta = i * 2.39996, r = 11 + 15 * noise(i,4), x = Math.cos(theta)*r, y = Math.sin(theta)*r*.68-3;
      return <g key={i}><path d={`M${x*.32},${y*.33+6}Q${x*.65},${y-1} ${x},${y}`} fill="none" stroke={i%4 ? "#49422a" : "#8d773a"} strokeWidth=".85"/>
        <ellipse cx={x} cy={y} rx="2.3" ry=".97" transform={`rotate(${theta*57.3+35} ${x} ${y})`} fill={i%5 ? "#3d3524" : "#d39950"} />
      </g>;
    })}
    <ellipse cy="-2" rx="8.5" ry="5.8" fill="#9a965c" stroke="#433d27" strokeWidth=".9" />
    {series(10).map(i => <path key={i} d="M0 -2q3 -2.3 7 0" transform={`rotate(${i*36} 0 -2) scale(1 .85)`} stroke="#4d492b" strokeWidth=".75" fill="none"/>)}
  </g>;
}

const ArtDefinitions = memo(function ArtDefinitions() {
  return <svg className={s.artDefs} aria-hidden="true" focusable="false" width="0" height="0"><defs>
    <linearGradient id="folia-coral" x1=".8" y1="0" x2=".3" y2="1" gradientUnits="objectBoundingBox">
      <stop stopColor="#f8a56d"/><stop offset=".3" stopColor="#e97e52"/><stop offset=".64" stopColor="#dc6243"/><stop offset="1" stopColor="#8e4633"/>
    </linearGradient>
    <linearGradient id="folia-rouge" x1="0%" x2="82%" y1="0%" y2="100%">
      <stop stopColor="#f09b67"/><stop offset=".28" stopColor="#ea7850"/><stop offset=".65" stopColor="#bf5339"/><stop offset="1" stopColor="#873f30"/>
    </linearGradient>
    <radialGradient id="folia-bleed" cx="32%" cy="46%" r="68%"><stop stopColor="#f6ae78" stopOpacity=".34"/><stop offset=".51" stopColor="#e46645" stopOpacity=".08"/><stop offset=".9" stopColor="#9b3929" stopOpacity=".19"/><stop offset="1" stopColor="#ae4b34" stopOpacity=".27"/></radialGradient>
    <linearGradient id="folia-apricot" x1="18%" y1="9%" x2="71%" y2="100%">
      <stop stopColor="#f6b182"/><stop offset=".33" stopColor="#ee9968"/><stop offset=".7" stopColor="#e58355"/><stop offset="1" stopColor="#b45238"/>
    </linearGradient>
    <linearGradient id="folia-leaf" x1="0" x2="1" y1=".4" y2=".65">
      <stop stopColor="#a2a270"/><stop offset=".35" stopColor="#82905a"/><stop offset=".54" stopColor="#7a8552"/><stop offset=".59" stopColor="#b1af78"/><stop offset="1" stopColor="#858e5d"/>
    </linearGradient>
    <linearGradient id="folia-pod"><stop stopColor="#566143"/><stop offset=".38" stopColor="#acac7c"/><stop offset=".56" stopColor="#c7bd87"/><stop offset=".78" stopColor="#92966b"/><stop offset="1" stopColor="#626b4d"/></linearGradient>
    <pattern id="folia-pigment" width="97" height="109" patternUnits="userSpaceOnUse">
      {series(320).map(i => <ellipse key={i} cx={noise(i,3)*97} cy={noise(i,21)*109} rx={.28+noise(i,5)*.9} ry={.2+noise(i,7)*.44} fill={i%3 ? "#78342c" : "#fff2c3"} opacity={.16+noise(i,8)*.36}/>)}
    </pattern>
    <g id="folia-flower">
      <Petal width={65} height={80} seed={2} angle={-40} paint="rouge" />
      <Petal width={69} height={84} seed={4} angle={28} paint="apricot" />
      <Petal width={55} height={75} seed={12} angle={-109} paint="coral" />
      <Petal width={65} height={84} seed={7} angle={109} paint="rouge" />
      <Stamens />
      <g transform="translate(-4 6) skewX(-14) scale(1 .66)"><Petal width={42} height={53} seed={9} angle={-145} paint="coral"/></g>
    </g>
    <g id="folia-profile">
      <g transform="scale(.87 .82)"><Petal width={39} height={63} seed={7} angle={-48} paint="rouge"/>
        <Petal width={42} height={76} seed={14} angle={-9} paint="apricot"/>
        <Petal width={39} height={67} seed={5} angle={26} paint="coral"/>
        <Petal width={32} height={54} seed={3} angle={-37} paint="rouge"/>
      </g>
      <path d="M-15-8Q-3 0 3-2q7 0 15-11Q12 3 0 5q-10-1-15-13Z" fill="url(#folia-leaf)" stroke="#51583c" strokeWidth=".8"/>
    </g>
    <g id="folia-capsule">
      <path d="M-3 0C-3-6-10-7-14-17c-5-12 0-24 4-30q6-6 18-2c8 5 11 23 5 33C8-7 3-6 3 0Z" fill="url(#folia-pod)" stroke="#54573d" strokeWidth="1.3"/>
      {series(13).map(i => {const x=(i-6)*1.7;return <path key={i} d={`M${x},-47 Q${x*2.2},-25 ${x*.3},-7`} fill="none" stroke={i%3 ? "#5d6347":"#ded3a3"} strokeWidth=".75" opacity=".8"/>;})}
      <path d="m-15-49 6 1 1-3 6 2 3-3 4 3 5-1 1 3 6 1-5 4-10 1-13-3Z" fill="#9c9467" stroke="#53563e" strokeWidth="1.1"/>
      {series(7).map(i => <path key={i} d={`M0 -47l${(i-3)*4} ${i%2 ? 3 : -2}`} fill="none" stroke="#51553e" strokeWidth=".9"/>)}
    </g>
    <g id="folia-bud">
      <path d="M0 0C-4-4-11-4-13 5c-5 13 2 26 10 30 9-6 17-22 13-30Q8-3 0 0Z" fill="url(#folia-pod)" stroke="#4d593b" strokeWidth="1"/>
      <path d="M1 0q4 16-4 34M-3 1q-6 15-1 30" fill="none" stroke="#626646" strokeWidth="1"/>
      {series(34).map(i=>{const y=noise(i,9)*27+2,x=(noise(i,8)-.55)*(21-y*.25);return <path key={i} d={`M${x} ${y}l${x*.22} -2.6`} stroke="#565b40" strokeWidth=".65"/>;})}
    </g>
  </defs></svg>;
});

function Unfurl({ children, start, end, origin = "0px 0px" }: { children: ReactNode; start: number; end: number; origin?: string }) {
  return <g data-unfurl="" data-start={start} data-end={end} style={{transformOrigin:origin}}>{children}</g>;
}

function Leaf({ length, width, bend, seed }: { length:number; width:number; bend:number; seed:number }) {
  const {contour,spine,veins,hatches}=leafGeometry(length,width,bend,seed);
  return <g strokeLinejoin="round" strokeLinecap="round">
    <path d={contour} fill="url(#folia-leaf)" stroke="#566044" strokeWidth=".85"/>
    <path d={contour} fill="url(#folia-pigment)" opacity=".46"/>
    <path d={hatches} fill="none" stroke="#646d4c" opacity=".74" strokeWidth=".55"/>
    <path d={veins} fill="none" stroke="#525e40" strokeWidth=".68"/>
    <path d={spine} fill="none" stroke="#d2c79b" strokeWidth="1.3"/><path d={spine} fill="none" stroke="#586141" strokeWidth=".53"/>
  </g>;
}

function Stalk({ d, width, start, end }: {d:string; width:number; start:number; end:number}) {
  const grow={pathLength:1,strokeDasharray:1,"data-draw":"","data-start":start,"data-end":end};
  return <g fill="none" strokeLinecap="round">
    <path {...grow} d={d} stroke="#545a3b" strokeWidth={width}/>
    <path {...grow} d={d} stroke="#b5ad78" strokeWidth={width*.54} transform="translate(-.3 -.1)"/>
  </g>;
}

function Roots({ x, y, scale=1 }: {x:number;y:number;scale?:number}) {
  const root=rootDrawing();
  return <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" strokeLinecap="round">
    <path d="M-.5-6C-5 6-5 19-9 32s-12 28-8 41c-2-15 7-26 11-39S1 14 4-3Z" fill="#b49467" stroke="#795c41" strokeWidth=".9"/>
    <path d="M-2 2q-1 17-7 32m2-9-10 10-10 2m14 7 4 8-2 8" stroke="#9b7c54" strokeWidth="1.1"/>
    <path d={root.roots} stroke="#846446" strokeWidth="1.16"/><path d={root.fibers} stroke="#967551" strokeWidth=".68"/>
  </g>;
}

// Coordinates are pixels on the 800 × 1200 watercolor. The cut crosses the
// flower stalk at its insertion, with the rest of the seam entirely in paper.
const bloomOutline = "M0 0H544V300L510 376 455 405H316L312 324H278L248 348H65L0 320Z";
const bloomHinge = { x: 295, y: 324 };
const corollaTip = { x: 119, y: 268 };

const PoppyPlate = memo(function PoppyPlate() {
  return <svg className={s.poppyPlate} viewBox="-125 -36 1035 1270" role="img" aria-labelledby="folia-specimen-title" aria-describedby="folia-specimen-description">
    <title id="folia-specimen-title">Papaver rhoeas, common poppy</title>
    <desc id="folia-specimen-description">A watercolor specimen with two scarlet flowers, an upright seed capsule, a nodding bud, divided leaves, and exposed roots. Dashed lines identify the corolla, capsule, calyx, and radix.</desc>
    <defs>
      <filter id="folia-lift-stock" filterUnits="userSpaceOnUse" x="0" y="0" width="800" height="1200" colorInterpolationFilters="sRGB">
        {/* Lift the scan's cream to white for multiply, then clear the unpainted stock. */}
        <feComponentTransfer>
          <feFuncR type="linear" slope="1.034" />
          <feFuncG type="linear" slope="1.077" />
          <feFuncB type="linear" slope="1.192" />
        </feComponentTransfer>
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -9 -9 -9 27 0" />
      </filter>
      <image id="folia-watercolor" className={s.watercolor} width="800" height="1200"
        href="/variants/local-personal-80-astra-raster/gpt-6.2-astra/art/iter4-botanical-poppy.webp" filter="url(#folia-lift-stock)" />
      <clipPath id="folia-bloom-cut"><path d={bloomOutline} /></clipPath>
      <clipPath id="folia-stalk-cut"><path clipRule="evenodd" d={`M0 0H800V1200H0Z ${bloomOutline}`} /></clipPath>
      <marker id="folia-ink-point" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" viewBox="-5 -5 10 10" refX="0" refY="0">
        <circle r="3.5" className={s.inkPoint} />
      </marker>
    </defs>
    <g data-watercolor-scene="">
      <use href="#folia-watercolor" clipPath="url(#folia-stalk-cut)" />
      <g data-watercolor-bloom=""><use href="#folia-watercolor" clipPath="url(#folia-bloom-cut)" /></g>
      <g className={s.leaders} fill="none" markerEnd="url(#folia-ink-point)">
        <polyline data-corolla-leader="" points={`-100,306 -12,306 ${corollaTip.x},${corollaTip.y}`} />
        <polyline points="845,175 729,175 610,228" />
        <polyline points="-100,504 -8,504 123,529" />
        <polyline points="700,1118 499,1118 388,1104" />
      </g>
      <g className={s.plateLetter}>
        <text x="-100" y="291">corolla</text>
        <text x="845" y="160" textAnchor="end">capsule</text>
        <text x="-100" y="489">calyx</text>
        <text x="700" y="1103" textAnchor="end">radix</text>
      </g>
    </g>
  </svg>;
});

function watercolorPainter(root: HTMLElement) {
  const scene = root.querySelector<SVGGElement>("[data-watercolor-scene]");
  const bloom = root.querySelector<SVGGElement>("[data-watercolor-bloom]");
  const tip = root.querySelector<SVGPolylineElement>("[data-corolla-leader]")?.points.getItem(2);
  let previous = "";
  return (progress: number, reduced: boolean) => {
    const key = reduced ? "static" : progress.toFixed(3);
    if (key === previous || !scene || !bloom || !tip) return;
    previous = key;
    const t = reduced ? 1 : progress * progress * (3 - 2 * progress);
    const sx = .84 + .16 * t;
    const sy = .82 + .18 * t;
    bloom.setAttribute("transform", `translate(${bloomHinge.x} ${bloomHinge.y}) scale(${sx} ${sy}) translate(${-bloomHinge.x} ${-bloomHinge.y})`);
    tip.x = bloomHinge.x + (corollaTip.x - bloomHinge.x) * sx;
    tip.y = bloomHinge.y + (corollaTip.y - bloomHinge.y) * sy;
    const sway = reduced ? 0 : Math.sin(Math.PI * progress) * 1.6;
    scene.setAttribute("transform", `translate(0 ${reduced ? 0 : progress * 33}) rotate(${sway} 367 1016)`);
  };
}

function usePlateGrowth() {
  const ref=useRef<HTMLElement>(null);
  useEffect(()=>{
    const root=ref.current;
    if(!root) return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const paintWatercolor = watercolorPainter(root);
    const findPlates=()=>Array.from(root.querySelectorAll<HTMLElement>("[data-plate]"),plate=>({
      plate,
      organs:Array.from(plate.querySelectorAll<SVGElement>("[data-draw],[data-unfurl]"),el=>({
        el,start:Number(el.dataset.start),end:Number(el.dataset.end),last:-1,
      })),
    }));
    let plates=findPlates(), frame=0;
    let exposure: number | undefined;
    let previousPaint = performance.now();
    function paint(time = performance.now()){
      frame=0;
      const blend = 1 - Math.exp(-clamp(time - previousPaint, 0, 50) / 55);
      previousPaint = time;
      for(const {plate,organs} of plates){
        const box=plate.getBoundingClientRect();
        if (plate.dataset.plate === "front") {
          const target = clamp((innerHeight * .27 - box.top) / Math.max(1, box.height * .75));
          const visible = box.bottom > 0 && box.top < innerHeight;
          exposure = exposure === undefined || reduced.matches || !visible ? target : exposure + (target - exposure) * blend;
          if (Math.abs(target - exposure) < .001) exposure = target;
          else schedule();
          paintWatercolor(exposure, reduced.matches);
          continue;
        }
        const progress=clamp((innerHeight*.96-box.top)/(innerHeight*.66+box.height*.17));
        for(const organ of organs){
          const {el,start,end}=organ;
          const t=reduced.matches?1:Math.round(clamp((progress-start)/(end-start))*500)/500;
          if(t===organ.last) continue;
          organ.last=t;
          if(el.hasAttribute("data-draw")) el.style.strokeDashoffset=String(1-t);
          else {
            const ease=t*t*(3-2*t);
            el.style.transform=`scale(${ease},${.25+ease*.75}) rotate(${(1-ease)*-11}deg)`;
            el.style.opacity=String(Math.min(1,t*4));
          }
        }
      }
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
    paint();
    const size=new ResizeObserver(schedule);size.observe(root);
    const graph=root.querySelector("[data-plate='garden']");
    const observer=new MutationObserver(()=>{plates=findPlates();schedule();});
    if(graph) observer.observe(graph,{subtree:true,childList:true});
    window.addEventListener("scroll",schedule,{passive:true,capture:true});
    window.addEventListener("resize",schedule);reduced.addEventListener("change",schedule);
    return ()=>{cancelAnimationFrame(frame);size.disconnect();observer.disconnect();window.removeEventListener("scroll",schedule,true);window.removeEventListener("resize",schedule);reduced.removeEventListener("change",schedule);};
  },[]);
  return ref;
}

function SeedStudy({stage}:{stage:number}) {
  const seedOutline="M-33-6C-31-26-10-32 12-24c23 8 31 29 16 41-9 7-16 8-19 1C5 9 4 14-6 16c-17 4-31-5-27-22Z";
  return <svg className={s.study} viewBox="0 0 240 166" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round">
      {stage===0 ? <g transform="translate(117 92) rotate(-28)">
        <Unfurl start={-.55} end={.34}>
          <path d={seedOutline} fill="#899066" stroke="#e2dcbc" strokeWidth="1.3"/>
          <path d="M-25 0C-20-20-1-23 13-16c12 6 17 15 13 23M-24 9Q-8 17 2 9" stroke="#dde0b9" />
          {series(65).map(i=>{const a=i*2.39996,r=Math.sqrt(i/65);const x=Math.cos(a)*r*26,y=Math.sin(a)*r*17-5;return <path key={i} d={`M${x-1.7} ${y}q1-2.7 3.3-2.1l1.3 1.9-1.6 1.8-2.5-.4Z`} fill="#717956" stroke="#c7ce9e" strokeWidth=".64"/>;})}
        </Unfurl>
        <path d="M25 13C35 19 23 32 35 39c3 2 6 2 9 2m-12-4q-4 4-3 8" data-draw="" data-start=".28" data-end=".65" pathLength="1" strokeDasharray="1" stroke="#c7c89b" strokeWidth="1.7"/>
      </g> : <>
        <g transform="translate(119 129) scale(.5 .47)"><Roots x={0} y={0}/></g>
        <path d={stage===1?"M119 131C114 106 137 85 123 62":"M119 131C128 104 111 66 133 38"} stroke="#d3d4a5" strokeWidth="2" pathLength="1" strokeDasharray="1" data-draw="" data-start="-.25" data-end=".43"/>
        <g transform={stage===1?"translate(125 76)":"translate(123 89)"}><Unfurl start={.17} end={.62}>
          <g transform="rotate(-58)"><StudyLeaf width={stage===1?11:13} length={stage===1?50:54} bend={-3} seed={3} whole={stage===1}/></g>
          <g transform="rotate(49)"><StudyLeaf width={stage===1?10:13} length={stage===1?42:53} bend={7} seed={6} whole={stage===1}/></g>
        </Unfurl></g>
        {stage===1?<g transform="translate(123 62) rotate(-15)"><Unfurl start={.42} end={.85}><StudyLeaf width={6} length={24} bend={5} seed={4} whole/></Unfurl></g>:<>
          <path d="M122 103Q154 81 159 61t16-1" stroke="#d3d4a5" strokeWidth="1.4" pathLength="1" strokeDasharray="1" data-draw="" data-start=".21" data-end=".63"/>
          <g transform="translate(174 60) scale(.39)"><Unfurl start={.59} end={.81}><use href="#folia-bud"/></Unfurl></g>
          <g transform="translate(133 38) rotate(-11) scale(.37)"><Unfurl start={.4} end={.92}><use href="#folia-flower"/></Unfurl></g>
        </>}
      </>}
    </g>
  </svg>;
}

function StudyLeaf({width,length,bend,seed,whole=false}:{width:number;length:number;bend:number;seed:number;whole?:boolean}){
  const leaf=leafGeometry(length,width,bend,seed);
  if(!whole) return <g><path d={leaf.contour} stroke="#d6d6ac" fill="#82926a"/><path d={leaf.spine+leaf.veins} stroke="#daddaa" fill="none" strokeWidth=".66"/></g>;
  return <g><path d={`M0 0Q${-width*1.8} ${-length*.42} ${bend} ${-length}Q${width*2} ${-length*.5} 0 0Z`} fill="#91a079" stroke="#dadcbc"/>
    <path d={`M0 0 Q${bend*.4+1} ${-length*.48} ${bend} ${-length}`} stroke="#e2dfb9"/>
    {series(7).map(i=>{const t=(i+1)/9,y=-length*t,w=width*Math.sin(t*Math.PI)*.83;return <path key={i} d={`M${bend*t} ${y}q${-w*.6} -3 ${-w} -6m${w} 6q${w*.5} -2 ${w} -6`} stroke="#d4d7a9" strokeWidth=".55"/>;})}
  </g>;
}

const stages=[
  ["Capture","Keep the seed.","A line from a book, a sketch from a walk. Give the observation a place to land."],
  ["Connect","Follow a root.","Link one note to another. A shared colour, question, or phrase becomes a path back."],
  ["Revisit","Return to the bloom.","Open a note through its connections. An older thought may have more to say today."],
];

const FieldGuide=memo(function FieldGuide(){
  return <section className={s.guide} id="folia-guide" aria-labelledby="folia-guide-title">
    <div className={s.guideHead}><h2 id="folia-guide-title">The field guide.</h2><span>Germination studies <i>I–III</i></span></div>
    <div className={s.studies}>{stages.map(([action,title,desc],i)=><figure key={action} className={s.studyFigure} data-plate="study">
      <SeedStudy stage={i}/>
      <figcaption><span className={s.studyKey}><i>{["i","ii","iii"][i]}.</i> {action}</span>
        <h3>{title}</h3><p>{desc}</p></figcaption>
    </figure>)}</div>
  </section>;
});

const NotebookPlate=memo(function NotebookPlate({book,active,onSelect}:{book:Notebook;active:string;onSelect:(id:string)=>void}){
  const height=112+Math.ceil(book.notes.length/2)*113;
  const anchors=book.notes.map((_,i)=>plotNote(i,height));
  const chosen=book.notes.find(n=>n.id===active)??book.notes[0];
  const ix=new Map(book.notes.map((n,i)=>[n.id,i]));
  const incident=new Map(book.notes.map(n=>[n.id,[] as Notebook["links"]]));
  for(const link of book.links){incident.get(link.from)?.push(link);incident.get(link.to)?.push(link);}
  const neighbours=(incident.get(chosen.id)??[]).map(link=>link.from===chosen.id?link.to:link.from);
  return <div className={s.plotColumn}>
    <div className={s.plotTop}><i>Living collection</i><span>{book.notes.length} notes <b>·</b> {book.links.length} {book.links.length===1?"link":"links"}</span></div>
    <div className={s.plot} style={{aspectRatio:`620 / ${height}`}} data-plate="garden" aria-label="Flowering notebook">
      <svg viewBox={`0 0 620 ${height}`} className={s.notebookDrawing} aria-hidden="true">
        <Roots x={trunkX(height-44,height)} y={height-44} scale={.52}/>
        <Stalk d={trunkPath(height)} width={3.5} start={-.8} end={.5}/>
        <g transform={`translate(${trunkX(34,height)} 34) rotate(10) scale(.45)`}><use href="#folia-capsule"/></g>
        {book.links.map(({from,to})=>{
          const ia=ix.get(from),ib=ix.get(to);if(ia===undefined||ib===undefined)return null;
          const a=anchors[ia],b=anchors[ib],bend=a.sign===b.sign?a.sign*75:0;
          const top=Math.min(a.y,b.y)-42;
          const path=a.sign===b.sign
            ? `M${a.x} ${a.y-4}C${a.x+bend} ${a.y-36} ${b.x+bend*.75} ${b.y+20} ${b.x} ${b.y-4}`
            : `M${a.x} ${a.y-4}C${a.x+18} ${top-20} ${b.x-27} ${top} ${b.x} ${b.y-4}`;
          return <g key={from+"-"+to} className={s.filament} data-pollen-link=""><path d={path} pathLength="1" className={s.pollenTrace}/><path d={path} className={s.pollenDashes}/></g>;
        })}
        {book.notes.map((n,i)=>{
          const {x,y,midX,midY,d,sign}=anchors[i];
          const connections=incident.get(n.id)??[];
          const connected=connections.length>0;
          return <g key={n.id} data-shoot={n.id}>
            <g className={s.shootInk}><Stalk d={d} width={2.4} start={-.56} end={.61}/></g>
            <g transform={`translate(${midX} ${midY}) rotate(${sign*42})`}><Unfurl start={-.45} end={.75}><Leaf length={49} width={10} bend={sign*8} seed={i+7}/></Unfurl></g>
            <g transform={`translate(${midX+sign*3} ${midY-2}) rotate(${sign*85})`}><Leaf length={34} width={7} bend={sign*6} seed={i+13}/></g>
            <g transform={`translate(${x} ${y}) rotate(${sign*12}) scale(.38)`}>
              <Unfurl start={-.18} end={.68}><g className={s.newFlower} key={connected?"open":"bud"}><use href={connected?"#folia-flower":"#folia-profile"}/></g></Unfurl>
            </g>
            {connections.slice(1,4).map((link,j)=><g key={link.from+link.to} transform={`translate(${midX-sign*j*11} ${midY+j*3}) scale(${sign} 1)`}>
              <path d={`M0 0q${9+j*3} -12 ${7+j*4} ${-25-j*6}`} className={s.newStem} fill="none" stroke="#707d53" strokeWidth="1.35" pathLength="1" strokeDasharray="1"/>
              <g transform={`translate(${7+j*4} ${-25-j*6}) rotate(${j*13-12}) scale(.16)`}><g className={s.newFlower}><use href="#folia-profile"/></g></g>
            </g>)}
          </g>;
        })}
      </svg>
      {book.notes.map((n,i)=>{const {x,y,sign}=anchors[i];return <button key={n.id} id={`folia-label-${n.id}`} type="button" className={s.noteLabel} aria-pressed={chosen.id===n.id} title={n.title} data-side={sign===1?"right":"left"}
        style={{[sign===1?"left":"right"]:`${(sign===1?x+3:620-x+3)/620*100}%`,top:`${(y+21)/height*100}%`}}
        onClick={()=>onSelect(n.id)}><span>{n.title}</span></button>;})}
    </div>
    <div className={s.noteSlip} aria-live="polite" aria-atomic="true">
      <span className={s.slipMark} aria-hidden="true">❧</span><div><h3>{chosen.title}</h3>
        {chosen.body && <p>{chosen.body}</p>}
        {neighbours.length>0 && <div className={s.backlinks}><span>Linked to</span> {neighbours.map(id=><button type="button" key={id} onClick={()=>onSelect(id)}>{book.notes[ix.get(id)!].title}</button>)}</div>}
      </div>
    </div>
  </div>;
});

function Conservatory(){
  const stored=useSyncExternalStore(subscribeNotebook,notebookSnapshot,initialSnapshot);
  const book=useMemo(()=>decodeBook(stored),[stored]);
  const [mode,setMode]=useState<"plant"|"link">("plant");
  const [title,setTitle]=useState("");
  const [body,setBody]=useState("");
  const [parent,setParent]=useState("sketch");
  const [from,setFrom]=useState("sketch");
  const [to,setTo]=useState("colour");
  const [active,setActive]=useState("sketch");
  const [message,setMessage]=useState("");
  const titleField=useRef<HTMLInputElement>(null);
  const showShoot=useRef<string | null>(null);
  useEffect(()=>{
    const id=showShoot.current;
    if(!id) return;
    showShoot.current=null;
    const label=document.getElementById(`folia-label-${id}`);
    if(label && matchMedia("(max-width: 680px)").matches){
      const box=label.getBoundingClientRect();
      if(box.top<0 || box.bottom>innerHeight){
        label.focus({preventScroll:true});
        label.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
      }
    }
  },[stored]);
  const valid=(id:string)=>book.notes.some(n=>n.id===id);
  const source=valid(from)?from:book.notes[0].id;
  const dest=valid(to)?to:(book.notes.find(n=>n.id!==source)?.id??"");
  const hasFilament=linked(book.links,source,dest);
  const options=book.notes.map(n=><option key={n.id} value={n.id}>{n.title}</option>);
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const current=decodeBook(notebookSnapshot());
    let result:Notebook;
    let feedback:string;
    if(mode==="plant"){
      const text=title.trim();
      if(!text){titleField.current?.setCustomValidity("Give your note a name.");titleField.current?.reportValidity();return;}
      const id=typeof crypto.randomUUID==="function"?crypto.randomUUID():`n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
      const note={id,title:text,body:body.trim()};
      const related=current.notes.find(n=>n.id===parent);
      result={notes:[...current.notes,note],links:related?[...current.links,{from:related.id,to:id}]:current.links};
      feedback=related?`“${text}” grew a shoot linked to “${related.title}”.`:`“${text}” grew a new shoot.`;
      setActive(id);setTitle("");setBody("");setParent(id);setFrom(id);showShoot.current=id;
    } else {
      if(source===dest){setMessage("Choose two different notes to cross-pollinate.");return;}
      if(!current.notes.some(n=>n.id===source)||!current.notes.some(n=>n.id===dest)){setMessage("Choose two notes from the collection.");return;}
      const exists=linked(current.links,source,dest);
      if(hasFilament!==exists){setMessage("The collection changed. Check the selected pair again.");return;}
      if(hasFilament){
        result={...current,links:current.links.filter(e=>!((e.from===source && e.to===dest)||(e.to===source && e.from===dest)))};
        feedback="The filament between these notes has been removed.";
      }else{
        result={...current,links:[...current.links,{from:source,to:dest}]};
        feedback="A new pollen filament joins the two notes.";
      }
      setActive(dest);showShoot.current=dest;
    }
    const persisted=saveNotebook(result);
    setMessage(feedback+(persisted?"":" This collection is available for this visit."));
  }
  function changeMode(value:"plant"|"link"){setMode(value);setMessage("");}
  return <section id="folia-garden" className={s.garden} aria-labelledby="folia-garden-title">
    <div className={s.gardenHead}><p className={s.edition}><span aria-hidden="true"/>The working collection</p>
      <h2 id="folia-garden-title">The conservatory.</h2>
      <p>Plant a note, then join it to a thought already growing here. Select a flower’s label to read the note.</p>
    </div>
    <div className={s.gardenBody}>
      <div className={s.gardenDesk}>
        <div className={s.modes} role="group" aria-label="Notebook action">
          <button type="button" aria-pressed={mode==="plant"} onClick={()=>changeMode("plant")}>Plant a note</button>
          <button type="button" aria-pressed={mode==="link"} onClick={()=>changeMode("link")}>Cross-pollinate</button>
        </div>
        <form onSubmit={submit} className={s.form}>
          {mode==="plant"?<>
            <label htmlFor="folia-note-title">Note title</label>
            <input ref={titleField} id="folia-note-title" value={title} onChange={e=>{e.target.setCustomValidity("");setTitle(e.target.value);}} maxLength={64} required placeholder="A thought to keep"/>
            <label htmlFor="folia-note-body">Field notes <i>(optional)</i></label>
            <textarea id="folia-note-body" rows={2} value={body} onChange={e=>setBody(e.target.value)} placeholder="What caught your attention?"/>
            <label htmlFor="folia-parent">Link to</label>
            <select id="folia-parent" value={valid(parent)?parent:""} onChange={e=>setParent(e.target.value)}><option value="">Grow independently</option>{options}</select>
          </>:<>
            <label htmlFor="folia-from">From note</label>
            <select id="folia-from" value={source} onChange={e=>setFrom(e.target.value)}>{options}</select>
            <label htmlFor="folia-to">To note</label>
            <select id="folia-to" value={dest} onChange={e=>setTo(e.target.value)}>{options}</select>
          </>}
          <button className={s.primary} type="submit">{mode==="plant"?"Plant note":hasFilament?"Unlink notes":"Link notes"} <Arrow/></button>
        </form>
        <p className={s.formMessage} role="status">{message}</p>
      </div>
      <NotebookPlate book={book} active={active} onSelect={setActive}/>
    </div>
  </section>;
}


export function PageFour() {
  const modality=useInputModality();
  const root=usePlateGrowth();
  return <div className={`${s.page} ${fontVarsClass}`} data-input-modality={modality}>
    <ArtDefinitions/>
    <main ref={root} className={s.folio}>
      <header className={s.masthead} id="folia-cover">
        <a href="#folia-cover" className={s.wordmark} aria-label="Folia home"><PrinterMark/>Folia</a>
        <nav aria-label="Folio sections"><a href="#folia-guide">Field guide</a><a href="#folia-garden">Conservatory <span aria-hidden="true">↗</span></a></nav>
      </header>
      <section className={s.cover} aria-labelledby="folia-title">
        <div className={s.coverCopy}>
          <p className={s.edition}><span aria-hidden="true"/> The living notebook</p>
          <h1 id="folia-title">A natural<br/> <i>history</i> <span className={s.ending}>of<br/> thought.</span></h1>
          <p className={s.deck}>A second brain for the things you notice. Collect your notes, link ideas, and see what grows between them.</p>
          <a className={s.primary} href="#folia-garden">Plant a note <Arrow/></a>
        </div>
        <figure className={s.specimen} data-plate="front">
          <div className={s.figureNumber}><span>Plate</span> IV</div>
          <PoppyPlate/>
          <figcaption><i>Papaver rhoeas</i><span>Common poppy</span></figcaption>
        </figure>
      </section>
      <div className={s.turn}><span>Folia <i>/</i> Illustrated field notes</span><a href="#folia-guide">Leaf through the guide <Arrow down/></a></div>
      <FieldGuide/>
      <Conservatory/>
      <footer className={s.colophon}><a href="#folia-cover" className={s.wordmark} aria-label="Folia, back to cover"><PrinterMark/>Folia</a><span>End of the field notes <i>❧</i></span></footer>
    </main>
    <IterationSwitcher current={4} theme="light" label="Herbarium" />
  </div>;
}
