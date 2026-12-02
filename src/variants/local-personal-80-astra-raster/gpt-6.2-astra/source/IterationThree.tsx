"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, PointerEvent, RefObject } from "react";
import { fontVarsClass } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import s from "./IterationThree.module.css";

type Ink = "b" | "r";
type Writing = { text: string; marks: string };
type Sheet = Writing & { id: string; number: number };
type Desk = { draft: Writing; sheets: Sheet[]; ink: Ink; editing: string | null };
type DeskActions = {press:(key:string,alt?:string)=>void; open:(sheet:Sheet)=>void; follow:(value:string)=>void};
const storageKey = "carbon-writing-desk:v1";
const blank = (): Writing => ({ text: "", marks: "" });
const samples = [
  "A walking inventory\nTake the long way home. Write down three things that changed since yesterday.\n\n#fieldnotes  [[Small rituals]]",
  "Small rituals\nLeave the notebook open to a clean page before making the first cup of coffee.\n\n#everyday  [[A walking inventory]]",
  "Things worth keeping\nThe blue of a matchbox. A sentence heard in passing. The recipe in the margin.\n\n#fieldnotes  #ideas",
];
function initialDesk(): Desk {
  return { draft: blank(), ink: "b", editing: null, sheets: samples.map((text, i) => ({
    id: `specimen-${i}`, number: 3 - i, text, marks: "b".repeat(text.length),
  })) };
}
function isWriting(item: unknown): item is Writing {
  if (!item || typeof item !== "object") return false;
  const w = item as Partial<Writing>;
  return typeof w.text === "string" && typeof w.marks === "string" &&
    w.text.length === w.marks.length && !/[^br]/.test(w.marks);
}
function restore(): Desk | null {
  try {
    const data = JSON.parse(window.localStorage.getItem(storageKey) || "null");
    if (data && isWriting(data.draft) && ["r", "b"].includes(data.ink) && Array.isArray(data.sheets) &&
      data.sheets.every((v: Sheet) => isWriting(v) && typeof v.id === "string" && Number.isInteger(v.number))) {
      return data;
    }
  } catch { /* Storage may be unavailable on a private desk. */ }
  return null;
}
function amend(previous: Writing, text: string, caret: number, ink: Ink): Writing {
  let start = 0;
  let before = previous.text.length;
  let after = text.length;
  while (before > 0 && after > caret && previous.text[before - 1] === text[after - 1]) { before--; after--; }
  while (start < before && start < after && previous.text[start] === text[start]) start++;
  return { text, marks: previous.marks.slice(0, start) + ink.repeat(after - start) + previous.marks.slice(before) };
}
function titleOf(sheet: Writing) { return sheet.text.trim().split("\n")[0] || "Untitled sheet"; }
function folio(n: number) { return String(n).padStart(3, "0"); }
function BrandMark() {
  return <svg viewBox="0 0 36 34" fill="none" aria-hidden="true"><path d="M3 18 22 3l10 5-19 15z" fill="currentColor"/><path d="m3 23 10 5L33 13M3 28l10 5L33 18" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/></svg>;
}
function Arrow({ down = false }: { down?: boolean }) {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true" style={{ transform: down ? "rotate(90deg)" : undefined }}><path d="M3 10h13M10 4l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
const rowSpecs: [string, string, number][] = [
  ["1", "!", 1], ["2", "@", 1], ["3", "#", 1], ["4", "$", 1], ["5", "%", 1], ["6", "^", 1],
  ["7", "&", 1], ["8", "*", 1], ["9", "(", 1], ["0", ")", 1], ["-", "_", 1], ["Backspace", "⌫", 1.42],
];
const rows: [string, string, number][][] = [
  rowSpecs, [..."qwertyuiop"].map(c => [c, c.toUpperCase(), 1] as [string,string,number]),
  [..."asdfghjkl"].map(c => [c, c.toUpperCase(), 1]) as [string,string,number][],
  [["Shift", "⇧", 1.45], ...[..."zxcvbnm"].map(c => [c,c.toUpperCase(),1] as [string,string,number]), [",","<",1], [".",">",1], ["/","?",1], ["Shift","⇧",1.45]],
];
rows[1].push(["[","{",1], ["]","}",1]);
rows[2].push([";",":",1], ["'","”",1], ["Enter","↵",1.6]);
const cap = "M-20-13 Q-25-13-25-7 L-26 5 Q-26 13-19 14 Q0 18 19 14 Q26 13 26 5 L25-7 Q25-13 19-13 Q0-16-20-13Z";

function Screw({ x,y,large=false }: { x:number; y:number; large?:boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${large ? 1.25 : 1})`}><circle cy="1.2" r="4.1" fill="#512e24"/><circle r="3.5" fill="url(#carbon-steel)"/><path d="m-1.9 1.2 3.8-2.4" stroke="#332c23" strokeWidth="1.2"/></g>;
}
function Spool({ x, reverse }: {x: number; reverse?: boolean}) {
  return <g transform={`translate(${x} 88) scale(1 .42)`}>
    <circle cy="7" r="86" fill="#0e100e"/>
    <circle r="84" fill="url(#carbon-reel)" stroke="#827e64" strokeWidth="2"/>
    {[78,74,70,66,62,58].map(i => <circle key={i} r={i} fill="none" stroke="#938875" strokeOpacity=".45" strokeWidth="1.5"/>)}
    <g className={reverse ? s.reelReverse : s.reel}>
      {Array.from({length:6},(_,i) => <g key={i} transform={`rotate(${i*60+13})`}><path d="M-9-22 Q-23-42-15-51 Q-2-58 17-48 Q23-42 11-23 Q4-17-9-22Z" fill="#0f1010" stroke="#6f6d5d" strokeWidth="3"/><path d="M-10-24Q-20-39-16-46" stroke="#aba693" fill="none" strokeWidth="1.5"/></g>)}
      <circle r="12" fill="url(#carbon-steel)" stroke="#24241c" strokeWidth="2"/><circle r="4.5" fill="#282821"/>
    </g>
  </g>;
}
const Machinery = memo(function Machinery({ svgRef, actions }: {
  svgRef: RefObject<SVGSVGElement | null>; actions: RefObject<DeskActions>;
}) {
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const key = (e.target as Element).closest<SVGGElement>("[data-key]");
    if (key?.dataset.key) { e.preventDefault(); actions.current.press(key.dataset.key, key.dataset.alt); }
  }
  return <svg ref={svgRef} className={s.machineSvg} viewBox="0 0 1000 480" aria-hidden="true" onPointerDown={pointer}>
    <defs>
      <linearGradient id="carbon-enamel" x1=".86" y1="0" x2=".2" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#ffa780"/><stop offset=".18" stopColor="#f48159"/><stop offset=".46" stopColor="#e96844"/><stop offset=".74" stopColor="#cb5236"/><stop offset="1" stopColor="#9b3828"/>
      </linearGradient>
      <linearGradient id="carbon-rim" x1=".62" y1="1" x2="1" y2=".08"><stop stopColor="#ffd3a1" stopOpacity="0"/><stop offset=".64" stopColor="#ffd3a1" stopOpacity=".25"/><stop offset=".89" stopColor="#ffe4b9" stopOpacity=".87"/><stop offset="1" stopColor="#ffdbab" stopOpacity=".42"/></linearGradient>
      <radialGradient id="carbon-contact"><stop stopColor="#110905" stopOpacity=".93"/><stop offset=".62" stopColor="#110905" stopOpacity=".77"/><stop offset="1" stopColor="#110905" stopOpacity="0"/></radialGradient>
      <linearGradient id="carbon-lip" x2=".1" y2="1"><stop stopColor="#ffac80"/><stop offset=".16" stopColor="#e4724e"/><stop offset=".5" stopColor="#bc4b34"/><stop offset=".9" stopColor="#95402e"/><stop offset="1" stopColor="#632c24"/></linearGradient>
      <linearGradient id="carbon-steel" x1="0" x2=".15" y1="0" y2="1"><stop stopColor="#f6edd8"/><stop offset=".2" stopColor="#9b9c8c"/><stop offset=".4" stopColor="#eae6d3"/><stop offset=".63" stopColor="#77796d"/><stop offset=".78" stopColor="#42463f"/><stop offset="1" stopColor="#a8a495"/></linearGradient>
      <linearGradient id="carbon-bed" x2=".25" y2="1"><stop stopColor="#171918"/><stop offset=".3" stopColor="#30332e"/><stop offset="1" stopColor="#514b3e"/></linearGradient>
      <linearGradient id="carbon-roller" x2="0" y2="1"><stop stopColor="#131412"/><stop offset=".24" stopColor="#494b43"/><stop offset=".4" stopColor="#595b51"/><stop offset=".56" stopColor="#353832"/><stop offset=".89" stopColor="#151615"/><stop offset="1" stopColor="#46483e"/></linearGradient>
      <radialGradient id="carbon-reel" cx=".3" cy=".23" r=".9"><stop stopColor="#818174"/><stop offset=".22" stopColor="#4a4b44"/><stop offset=".6" stopColor="#32342e"/><stop offset=".92" stopColor="#252720"/><stop offset="1" stopColor="#5f5f51"/></radialGradient>
      <linearGradient id="carbon-key" x1=".2" y1="0" x2=".75" y2="1"><stop stopColor="#60625a"/><stop offset=".22" stopColor="#494c44"/><stop offset=".72" stopColor="#333630"/><stop offset="1" stopColor="#2c2e29"/></linearGradient>
      <linearGradient id="carbon-keywall" x2=".23" y2="1"><stop stopColor="#77776a"/><stop offset=".28" stopColor="#484b43"/><stop offset=".7" stopColor="#22241f"/><stop offset="1" stopColor="#171914"/></linearGradient>
      <filter id="carbon-casting" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="8" stitchTiles="stitch"/><feDiffuseLighting surfaceScale="1.3" diffuseConstant="1" lightingColor="#d2b59a"><feDistantLight azimuth="315" elevation="43"/></feDiffuseLighting></filter>
      <pattern id="carbon-grit" patternUnits="userSpaceOnUse" width="96" height="96"><rect width="96" height="96" filter="url(#carbon-casting)"/></pattern>
      <pattern id="carbon-fleck" patternUnits="userSpaceOnUse" width="104" height="107"><path d="m7 13 1.3.1m10 45 .8-.2m32-33 1 .5m24 21 1.6-.1m-50 39 .7.2m67-18 1.2-.4m-60-49 1 .3m28 74 .6-.1" fill="none" stroke="#ffecd2" strokeOpacity=".48" strokeWidth="1.1"/><path d="m16 20 .8-.2m19 43 1-.2m40-40 1 .3m11 69 .6-.1" stroke="#753a29" strokeOpacity=".4"/></pattern>
      <pattern id="carbon-rolled-stock" patternUnits="userSpaceOnUse" width="94" height="270"><image href="/variants/local-personal-80-astra-raster/gpt-6.2-astra/art/iter3-cotton-paper.webp" width="94" height="270" preserveAspectRatio="none"/></pattern>
      <path id="carbon-wrap" d="M0-12H100v32Q100 30 99.6 33H.6Q.3 28 0 22Z"/>
      <linearGradient id="carbon-fold" x2="0" y2="1"><stop stopColor="#fff7e4" stopOpacity=".54"/><stop offset=".4" stopColor="#fffae7" stopOpacity=".66"/><stop offset=".78" stopColor="#a28b63" stopOpacity=".27"/><stop offset="1" stopColor="#61543e" stopOpacity=".55"/></linearGradient>
      <clipPath id="carbon-basket"><path d="M377 86Q389 150 496 157Q600 153 627 86Q551 114 501 103Q447 113 377 86Z"/></clipPath>
      <pattern id="carbon-metalgrain" patternUnits="userSpaceOnUse" width="14" height="5"><path d="M0 .5h10m-4 3h8" stroke="#f6e4bd" opacity=".16" strokeWidth=".5"/></pattern>
      <pattern id="carbon-knurls" patternUnits="userSpaceOnUse" width="4.2" height="5"><path d="M1 0v5" stroke="#111410" strokeWidth="1.4"/><path d="M2.2 0v5" stroke="#999b89" strokeOpacity=".65" strokeWidth=".8"/></pattern>
      <path id="carbon-shell" d="M163 66Q172 58 196 58H808Q829 59 836 74L952 389Q960 415 936 425Q913 436 877 438H118Q83 436 62 425Q43 413 53 390L151 84Q156 70 163 66Z"/>
      <path id="carbon-well" d="M183 198Q186 190 202 190H808Q821 191 825 201L889 379Q892 391 873 393L128 391Q111 390 116 378Z"/>
    </defs>
    <g fill="url(#carbon-contact)">
      <ellipse cx="479" cy="445" rx="468" ry="25"/>
      <ellipse cx="138" cy="446" rx="55" ry="8"/><ellipse cx="860" cy="446" rx="49" ry="7"/>
    </g>
    {[115,836].map(x=><g key={x}><path d={`M${x} 426h55l-3 20q-22 7-48-1z`} fill="#181813"/><path d={`M${x+4} 442q24 5 47 0`} stroke="#545044" fill="none"/></g>)}
    <path d="M59 399Q46 432 81 441Q101 448 129 450H875Q919 449 944 437Q957 431 953 402Z" fill="#322d26" stroke="#1b1916" strokeWidth="3"/>
    <path d="M58 398Q45 424 71 435Q97 446 124 446H884Q921 444 945 433Q955 427 953 405Z" fill="url(#carbon-lip)" stroke="#692f25" strokeWidth="2"/>
    <use href="#carbon-shell" fill="url(#carbon-enamel)" stroke="#9d4a33" strokeWidth="2"/>
    <use href="#carbon-shell" fill="url(#carbon-grit)" className={s.paintGrain}/>
    <use href="#carbon-shell" fill="url(#carbon-fleck)" opacity=".6"/>
    <path d="M57 402Q61 420 106 426Q128 430 166 430H859Q917 430 945 413" stroke="#ffd9af" strokeOpacity=".6" strokeWidth="2" fill="none"/>
    <path d="M61 385 159 85Q165 66 181 64" stroke="#ffbe91" strokeWidth="2" strokeOpacity=".38" fill="none"/>
    <use href="#carbon-shell" fill="none" stroke="url(#carbon-rim)" strokeWidth="3"/>
    <path d="M163 71Q167 59 182 59h633q14 0 19 13l29 76q4 16-14 21H151q-16-3-11-17Z" fill="#9c4937" stroke="#ffab80" strokeWidth="2"/>
    <path d="M182 70Q186 64 201 64H801q14 0 18 11l21 65q3 12-13 15H173q-16-2-11-13Z" fill="url(#carbon-bed)" stroke="#532f27" strokeWidth="4"/>
    <g className={s.carriage}>
      <path d="M136 13q10-7 27-5h676q19-1 25 10l10 36H126Z" fill="url(#carbon-bed)" stroke="#a7a599" strokeWidth="2"/>
      <rect x="84" y="26" width="838" height="9" rx="3" fill="url(#carbon-steel)"/>
      <rect x="152" y="9" width="694" height="37" rx="14" fill="url(#carbon-roller)" stroke="#171915" strokeWidth="2"/>
      <path className={s.platenRidge} d="M160 20H840m-680 4H840m-680 5H840" stroke="#e1ddc8" strokeOpacity=".13" strokeWidth="1"/>
      <g className={s.paperCurl} transform="translate(221 0) scale(5.66 1)">
        <use href="#carbon-wrap" fill="url(#carbon-rolled-stock)"/>
        <use href="#carbon-wrap" fill="url(#carbon-fold)"/>
      </g>
      {[101,845].map(x=><g key={x}><rect x={x} y="8" width="52" height="41" rx="7" fill="url(#carbon-roller)" stroke="#121512" strokeWidth="2"/><rect x={x+2} y="10" width="48" height="37" rx="6" fill="url(#carbon-knurls)"/></g>)}
      <path d="M165 43Q165 34 176 34H824Q837 33 837 45" stroke="#181914" strokeWidth="8" fill="none"/>
      <path d="M165 40Q165 32 176 32H824Q837 32 837 42" stroke="url(#carbon-steel)" strokeWidth="5" fill="none"/>
      {[275,713].map(x=><g key={x}><rect x={x} y="23" width="22" height="20" rx="5" fill="url(#carbon-roller)" stroke="#1d1e19" strokeWidth="1.5"/><path d={`M${x+3} 28h16`} stroke="#8e8f81" strokeWidth="1.3"/></g>)}
      <path d="M153 49h693v14H153Z" fill="url(#carbon-steel)" stroke="#282b25" strokeWidth="2"/>
      {Array.from({length:87},(_,i)=><path key={i} d={`M${158+i*7.9} 50v${i%5===0?8:4}`} stroke="#41463b" strokeWidth="1"/>)}
    </g>
    <Spool x={280}/><Spool x={722} reverse/>
    <g className={s.inkBand}><path d="M274 112 475 97h49l202 15-3 7-201-14h-46l-201 15z" fill="#181b18"/>
    <path d="m275 116 201-15h46l201 15" fill="none" stroke="#a24336" strokeWidth="3.3"/></g>
    <path d="M377 86Q389 150 496 157Q600 153 627 86Q551 114 501 103Q447 113 377 86Z" fill="#151813" stroke="#a9a99a" strokeWidth="2"/>
    <g clipPath="url(#carbon-basket)">{Array.from({length:43},(_,i)=>{
      const a=(i-21)*Math.PI/61, x=500+Math.sin(a)*139, y=97+Math.cos(a)*59;
      return <path key={i} d={`M${x} ${y}Q${500+(x-500)*.65} ${y-11} ${500+Math.sin(a)*31} ${97+Math.cos(a)*6}`} fill="none" stroke={i%3===0?"#bab9a6":"#77796e"} strokeWidth={i%2===0?1.9:1.3}/>;
    })}</g>
    <g className={s.striker}><path d="m501 151-5-51 5-6 5 55" fill="url(#carbon-steel)" stroke="#35382f"/><rect x="491" y="91" width="14" height="10" rx="2" fill="#b4ac96" stroke="#423f34"/></g>
    <path d="m480 78 9 21h23l10-21h-7l-6 14h-16l-6-14Z" fill="url(#carbon-steel)" stroke="#393c34" strokeWidth="1.4"/>
    <path d="M156 155q2 9 18 9h649q18 0 23-9" fill="none" stroke="#fca57c" strokeWidth="2"/>
    <g transform="rotate(-.7 501 178)">
      <rect x="453" y="165" width="96" height="23" rx="4.5" fill="#844431"/>
      <rect x="453" y="164" width="96" height="22" rx="4" fill="#d1c5ac" stroke="#b6a58d" strokeWidth="1"/>
      <rect x="453" y="164" width="96" height="22" rx="4" fill="url(#carbon-metalgrain)"/>
      <path d="M458 165h86" stroke="#f9eacf" strokeWidth="1"/>
      <circle cx="460" cy="175" r="1.8" fill="#686558"/><circle cx="542" cy="175" r="1.8" fill="#686558"/>
      <text x="501" y="182" textAnchor="middle" className={s.modelName}>Carbon</text>
    </g>
    <use href="#carbon-well" fill="#f99a71" stroke="#ffb58b" strokeWidth="4" transform="translate(0 3)"/>
    <use href="#carbon-well" fill="url(#carbon-bed)" stroke="#6f3f30" strokeWidth="4"/>
    {rows.map((row,r)=>{
      const gap=4.3, unit=46+r*2.8, total=row.reduce((sum,k)=>sum+k[2]*unit+gap,-gap);
      let x=501-total/2;
      return <g key={r}>{row.map(([key,alt,width],i)=>{
        const w=width*unit, cx=x+w/2, cy=213+r*42; x+=w+gap;
        const symbol=key.length>1 ? alt : key.toUpperCase();
        return <g key={i} transform={`translate(${cx} ${cy}) scale(${w/53} ${.84+r*.044})`} data-key={key} data-alt={alt} className={s.key}>
          <g className={s.keyTravel}>
            <path d="M-3 6v14h7V5" fill="url(#carbon-steel)"/>
            <path d={cap} transform="translate(1 8)" fill="#10120f" stroke="#1d201a" strokeWidth="2"/>
            <path d={cap} transform="translate(0 4.4)" fill="url(#carbon-keywall)" stroke="#151812" strokeWidth="1.8"/>
            <path d={cap} fill="url(#carbon-key)" stroke="#727568" strokeWidth="1.3"/>
            <path d="M-21-9Q-18-13 2-13" stroke="#b0b1a1" strokeOpacity=".75" fill="none" strokeWidth="1"/>
            <text textAnchor="middle" y={r===0 ? 6.3 : 5.8} className={s.keyLetter}>{symbol}</text>
          </g>
        </g>;
      })}</g>;
    })}
    <g transform="translate(500 377)" className={s.key} data-key=" "><g className={s.keyTravel}>
      <rect x="-171" y="-4" width="343" height="20" rx="6" fill="#171a15"/>
      <rect x="-173" y="-9" width="346" height="19" rx="6" fill="url(#carbon-key)" stroke="#797b6c" strokeWidth="1.5"/><path d="M-165-7h328" stroke="#929385" strokeOpacity=".65"/>
    </g></g>
    <Screw x={153} y={181}/><Screw x={850} y={181}/><Screw x={91} y={402}/><Screw x={914} y={402}/>
    <path d="M357 417h285" stroke="#873e2c" opacity=".5"/><path d="M357 418h285" stroke="#f9986d" opacity=".6"/>
  </svg>;
});

function PaintedInk({ page, start = 0, end = page.text.length }: {page: Writing; start?: number; end?: number}) {
  return Array.from(page.marks.slice(start, end).matchAll(/r+|b+/g), match => (
    <span key={match.index} className={match[0][0] === "r" ? s.redInk : undefined}>{page.text.slice(start + match.index, start + match.index + match[0].length)}</span>
  ));
}
function Stamp() {
  return <svg className={s.seal} viewBox="0 0 48 48" aria-hidden="true" fill="none">
    <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.4" strokeDasharray="59 1 47 .5"/>
    <circle cx="24" cy="24" r="17.8" stroke="currentColor" strokeWidth=".65"/>
    <path d="m12 25 13-11 10 5-13 11z" fill="currentColor"/><path d="m12 29 10 5 13-11" stroke="currentColor" strokeWidth="1.6"/></svg>;
}
const referencePattern = /\[\[[^\]\n]+\]\]|#[\p{L}\p{N}_-]+/gu;
function citations(text: string) { return Array.from(new Set(text.match(referencePattern) || [])); }

function excerptRanges(text: string, start: number) {
  const ranges: [number, number][] = [];
  let cursor = start;
  for (const match of text.slice(start).matchAll(referencePattern)) {
    const end = start + match.index;
    if (text.slice(cursor, end).trim()) ranges.push([cursor, end]);
    cursor = end + match[0].length;
  }
  if (text.slice(cursor).trim()) ranges.push([cursor, text.length]);
  return ranges;
}
function Etching({ kind }: {kind:string}) {
  if (kind === "specimen-0") return <svg viewBox="0 0 210 90" aria-hidden="true" className={s.etching} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 77q40-8 72-4t68-13q26-10 62-7M7 82q53-10 95-5t85-11M30 85q32-5 55-3" strokeWidth=".8"/>
    {[[47,8,.92],[81,32,.62],[133,15,.8],[157,28,.63],[116,37,.5]].map(([x,y,z],i)=><g key={i} transform={`translate(${x} ${y}) scale(${z})`}>
      <path d="M0 2q1 40-1 70m3-42 1 41" strokeWidth="1.6"/>
      {Array.from({length:15},(_,j)=>{const h=6+j*3.55,w=(j+1)*(1.29+(j%4)*.08);return <g key={j} strokeWidth={j%3===0?1.7:1}><path d={`M0 ${h-5}q${-w*.42} 7 ${-w} ${7+(j%3)}m${w} -8q${w*.63} 7 ${w+1} ${5+(j%4)}`}/><path d={`M-1 ${h}l${-w*.74} 8m${w*.84} -7l${w*.81} 9`}/></g>;})}
    </g>)}
  </svg>;
  if (kind==="specimen-1") return <svg viewBox="0 0 210 90" aria-hidden="true" className={s.etching} fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M34 68q26 20 92 15 40-3 48-15-38-15-77-14-39 1-63 14ZM42 68q19 12 55 13m37-4q21-4 31-9" strokeWidth="1.3"/>
    <path d="M57 29q3 37 20 44 18 9 42 0 17-8 20-44M139 36q22-16 26-2 4 16-31 28m5-19q13-11 17-6 1 7-19 16" strokeWidth="2.3"/>
    <ellipse cx="98" cy="29" rx="41" ry="11" strokeWidth="2"/><ellipse cx="98" cy="30" rx="35" ry="7" strokeWidth="1"/><path d="M67 32q30-11 61-1M70 33q26-7 52-2"/>
    {Array.from({length:14},(_,i)=><path key={i} d={`M${60+i*1.8} ${40+i*.12}q${2+i*.12} ${21+i*.6} ${15+i*.22} ${28+i*.38}`} strokeWidth={i%3===0?1.4:.65}/>)}
    <path d="M96 18q-10-5-2-10t1-6m13 14q9-7 2-10" opacity=".8"/>
  </svg>;
  if (kind==="specimen-2") return <svg viewBox="0 0 210 90" aria-hidden="true" className={s.etching} fill="none" stroke="currentColor" strokeLinejoin="round">
    <g transform="rotate(-12 100 47)"><path d="m50 27 91-8 23 19-92 12zM50 27l1 23 22 22 91-14V38M72 50l1 22m-18-39 2 16 12 14-1-14m8 6 84-12v11L76 67Z" strokeWidth="1.8"/>
    <path d="m61 29 76-7 15 13-76 10z"/>
    {Array.from({length:22},(_,i)=><path key={i} d={`m${77+i*3.7} ${57-i*.54} 2 5m-2-1.5 2-3.5`} strokeWidth=".8"/>)}
    <path d="m98 38 4-8 5 6 1-9 5 8z" fill="currentColor"/></g>
    <path d="m39 75 45-10 1 2-45 10zM122 75l54-7 1 2-55 7z"/><path d="m35 77 6-2m77 2 5-1" strokeWidth="5" strokeLinecap="round"/>
  </svg>;
  return <svg className={s.etching} viewBox="0 0 210 90" aria-hidden="true"><g transform="translate(62 16) rotate(-9 45 30)" fill="none" stroke="currentColor"><rect x="2" y="7" width="90" height="38" rx="2" strokeWidth="1.5"/><path d="M6 11h82v30H6z" strokeWidth=".8"/><text x="47" y="33" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Georgia,serif" fontSize="21" letterSpacing="2">FILED</text></g></svg>;
}
const ArchiveSheet = memo(function ArchiveSheet({sheet,actions}: {sheet:Sheet;actions:RefObject<DeskActions>}) {
  const refs = citations(sheet.text);
  const title = titleOf(sheet);
  const titleStart = sheet.text.length - sheet.text.trimStart().length;
  const titleEnd = titleStart + title.length;
  const excerpt = excerptRanges(sheet.text, titleEnd);
  return <article className={s.stack}>
    <div className={s.card}>
      <button type="button" className={s.openSheet} onClick={()=>actions.current.open(sheet)} aria-label={`Load sheet ${folio(sheet.number)}: ${title}`}>
        <span className={s.cardMeta}>Sheet Nº {folio(sheet.number)}<span className={s.openArrow}><Arrow/></span></span>
        <Etching kind={sheet.id}/>
        <span className={s.cardTitle}>{titleStart < sheet.text.length ? <PaintedInk page={sheet} start={titleStart} end={titleEnd}/> : title}</span>
        {excerpt.length > 0 && <span className={s.excerpt}>{excerpt.map(([start, end]) => <PaintedInk key={start} page={sheet} start={start} end={end}/>)}</span>}
      </button>
      {refs.length>0 && <div className={s.references} aria-label="Sheet references">{refs.map(value=><button key={value} onClick={()=>actions.current.follow(value)}>{value}</button>)}</div>}
    </div>
  </article>;
});
function Lever() {
  return <svg viewBox="0 0 140 78" className={s.leverSvg} aria-hidden="true"><path d="M127 68 107 71 92 48 34 35 17 17" stroke="#171814" strokeWidth="10" strokeLinejoin="round" fill="none"/><path d="M127 65 109 67 95 44 35 32 19 15" stroke="url(#carbon-steel)" strokeWidth="8" strokeLinejoin="round" fill="none"/><path d="m109 64-13-22-59-13" stroke="#eee3ca" strokeWidth="1.5" fill="none"/><path d="M5 5Q7 1 13 3l31 14q5 2 4 6l-3 7q-2 3-7 1L7 17Q1 14 3 10Z" fill="url(#carbon-keywall)" stroke="#1c201a" strokeWidth="2"/><path d="m8 6 31 14" stroke="#a9a691" strokeWidth="2" strokeLinecap="round"/><circle cx="125" cy="65" r="6" fill="url(#carbon-steel)" stroke="#35392f"/></svg>;
}
export function PageThree() {
  const modality = useInputModality();
  const [desk, setDesk] = useState<Desk>(initialDesk);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [outgoing, setOutgoing] = useState<Sheet | null>(null);
  const transfer = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const machine = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const archive = useRef<HTMLElement>(null);
  const pendingSave = useRef<(() => void) | null>(null);
  const lever = useRef<HTMLButtonElement>(null);
  const angle = useRef(0);
  const lastInput = useRef("");
  const lastLine = useRef(0);
  const editing = desk.sheets.find(note => note.id === desk.editing);
  const nextNumber = Math.max(0,...desk.sheets.map(note=>note.number))+1;
  const currentNumber = editing?.number ?? nextNumber;

  useEffect(() => {
    const stored = restore();
    queueMicrotask(() => { if (stored) setDesk(stored); setReady(true); });
  }, []);
  useEffect(() => {
    if (!ready) return;
    const save = () => {
      try { window.localStorage.setItem(storageKey, JSON.stringify(desk)); }
      catch { setNotice("This desk is full. Your current session still holds your sheets."); }
    };
    pendingSave.current=save;
    const timer = window.setTimeout(()=>{ save(); pendingSave.current=null; },180);
    return () => clearTimeout(timer);
  }, [desk, ready]);
  useEffect(() => {
    const flush=()=>pendingSave.current?.();
    window.addEventListener("pagehide",flush);
    return ()=>{window.removeEventListener("pagehide",flush);flush();};
  }, []);

  const motion = useCallback((target: Element | null | undefined, frames: Keyframe[], duration: number) => {
    if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    target.getAnimations().forEach(a=>a.cancel());
    target.animate(frames, { duration, easing:"cubic-bezier(.19,.75,.3,1)" });
  }, []);
  const strike = useCallback((key: string) => {
    const symbol = key.length === 1 ? key.toLowerCase() : key;
    const caps = svg.current?.querySelectorAll<SVGGElement>("[data-key]");
    caps?.forEach(cap => {
      if (cap.dataset.key === symbol || cap.dataset.alt === key) {
        motion(cap.firstElementChild, [{transform:"translateY(0)"},{transform:"translateY(5px)", offset:.25},{transform:"translateY(0)"}], 145);
      }
    });
    motion(svg.current?.querySelector(`.${s.striker}`), [
      {transform:"scaleY(1)"},{transform:"scaleY(1.72)",offset:.27},{transform:"scaleY(1)"},
    ], 115);
    angle.current += 3.5;
    machine.current?.style.setProperty("--reel-angle", `${angle.current}deg`);
  }, [motion]);
  const updatePitch = useCallback(() => {
    const field = area.current, layer = mirror.current, base = machine.current;
    if (!field || !layer || !base || !layer.firstChild) return;
    layer.scrollTop = field.scrollTop;
    let at = field.selectionEnd;
    const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && at >= (node.textContent?.length || 0)) {
      const next = walker.nextNode();
      if (!next) break;
      at -= node.textContent?.length || 0; node = next;
    }
    if (!node) return;
    const range = document.createRange();
    const size = node.textContent?.length || 0;
    const pos = Math.min(at,size);
    range.setStart(node,pos);
    range.setEnd(node,Math.min(pos+1,size));
    const r = range.getBoundingClientRect();
    const box = layer.getBoundingClientRect();
    if (!r.height || !box.width) return;
    const lineHeight = parseFloat(getComputedStyle(field).lineHeight);
    const line = Math.max(0,Math.floor((r.top-box.top+field.scrollTop)/lineHeight));
    const pitch = Math.max(0,Math.min(1,(r.left-box.left)/box.width));
    base.style.setProperty("--pitch", `${-pitch*5}%`);
    base.style.setProperty("--feed", `${-Math.min(line*5, 29)}px`);
    base.style.setProperty("--roller-turn", `${(line%4)*.85}px`);
    if (line !== lastLine.current) {
      motion(svg.current?.querySelector(`.${s.platenRidge}`), [{opacity:.15},{opacity:.75},{opacity:.35}],145);
      lastLine.current = line;
    }
  }, [motion]);
  useLayoutEffect(() => { updatePitch(); }, [desk.draft, updatePitch]);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const observer = new ResizeObserver(updatePitch); observer.observe(el);
    return () => observer.disconnect();
  }, [updatePitch]);

  function startWriting() {
    const field = area.current;
    if (!field) return;
    field.focus({preventScroll:true});
    const box = field.getBoundingClientRect();
    if (box.top < 14 || box.bottom > window.innerHeight-30) field.scrollIntoView({block:"center"});
  }
  useEffect(() => {
    if (!outgoing || !transfer.current) return;
    const el = transfer.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = el.animate(reduced ? [{opacity:1},{opacity:0}] : [
      {transform:"translate(0,0) rotate(-1deg)",opacity:1},
      {transform:"translate(2%,-14%) rotate(2deg)",opacity:1,offset:.34},
      {transform:"translate(12%,65%) rotate(7deg) scale(.86)",opacity:0},
    ],{duration:reduced?1:610,fill:"forwards",easing:"ease-in-out"});
    animation.onfinish=()=>setOutgoing(null);
    return ()=>animation.cancel();
  }, [outgoing]);
  function file() {
    if (!desk.draft.text.trim()) { setNotice("Type a thought on the sheet first."); startWriting(); return; }
    const sheet: Sheet = {...desk.draft, id:editing?.id ?? crypto.randomUUID(), number:currentNumber};
    setDesk(prev => ({...prev, draft:blank(), editing:null, sheets:[sheet,...prev.sheets.filter(n=>n.id!==sheet.id)]}));
    setTagFilter(""); setOutgoing(sheet);
    setNotice(`Sheet ${folio(sheet.number)} filed in the archive.`);
    motion(lever.current?.querySelector("svg"), [{transform:"rotate(0)"},{transform:"rotate(-14deg)",offset:.35},{transform:"rotate(0)"}],450);
    motion(paper.current, [{opacity:0,translate:"0 28px"},{opacity:1,translate:"0 0"}],380);
    startWriting();
  }
  function load(sheet: Sheet) {
    // Switching sheets also files an unfinished draft, preserving work on the roller.
    setDesk(prev => {
      let sheets = prev.sheets;
      if (prev.draft.text.trim() && prev.editing !== sheet.id) {
        const old = sheets.find(n => n.id === prev.editing);
        const saved = {...prev.draft, id:old?.id ?? crypto.randomUUID(), number:old?.number ?? nextNumber};
        sheets = [saved,...sheets.filter(n=>n.id!==saved.id)];
      }
      return {...prev, draft:prev.editing===sheet.id ? prev.draft : {text:sheet.text,marks:sheet.marks},editing:sheet.id,sheets};
    });
    setNotice(`Sheet ${folio(sheet.number)} on the roller.`);
    startWriting();
    requestAnimationFrame(()=> { area.current?.setSelectionRange(0,0); if(area.current) area.current.scrollTop = 0; updatePitch(); });
  }
  function follow(value:string) {
    if(value.startsWith("#")) {
      setTagFilter(value);
      archive.current?.scrollIntoView({block:"start"});
      return;
    }
    const name=value.slice(2,-2).trim();
    const target=desk.sheets.find(n=>titleOf(n).toLowerCase()===name.toLowerCase());
    if (target) {load(target);return;}
    const text=name+"\n";
    load({id:crypto.randomUUID(),number:nextNumber,text,marks:"b".repeat(text.length)});
    setNotice(`New linked sheet for “${name}”.`);
    requestAnimationFrame(()=>area.current?.setSelectionRange(text.length,text.length));
  }
  function input(event: FormEvent<HTMLTextAreaElement>) {
    const el = event.currentTarget, value = el.value, caret = el.selectionEnd;
    const native = event.nativeEvent as InputEvent;
    if (!lastInput.current) {
      const key = native.data?.slice(-1) || (native.inputType?.startsWith("delete") ? "Backspace" : value[caret-1] || "");
      strike(key==="\n" ? "Enter" : key);
    }
    lastInput.current = "";
    setDesk(prev=>({...prev,draft:amend(prev.draft,value,caret,prev.ink)}));
    if (notice) setNotice("");
  }
  function press(key: string, alt?: string) {
    const el = area.current;
    if (!el) return;
    startWriting(); strike(key);
    if (key === "Shift") {setShift(v=>!v);return;}
    let start = el.selectionStart;
    const end = el.selectionEnd;
    if (key==="Backspace" && start===end && start>0) start -= [...el.value.slice(0,start)].at(-1)?.length || 1;
    const insert = key==="Backspace" ? "" : key==="Enter" ? "\n" : shift ? (alt||key.toUpperCase()) : key;
    el.setRangeText(insert,start,end,"end");
    const value = el.value, caret = el.selectionEnd;
    setDesk(prev=>({...prev,draft:amend(prev.draft,value,caret,prev.ink)})); setShift(false); setNotice("");
  }
  const actions = useRef<DeskActions>({press,open:load,follow});
  useLayoutEffect(()=>{actions.current={press,open:load,follow};});
  return <div className={`${s.page} ${fontVarsClass}`} data-input-modality={modality}>
    <div className={s.desk} id="carbon-top">
      <header className={s.header}>
        <a href="#carbon-top" className={s.brand}><BrandMark/>Carbon</a>
        <nav aria-label="Writing desk navigation"><a className={s.deskLink} href="#carbon-writing">Writing desk</a><a className={s.archiveLink} href="#carbon-archive">Paper archive <Arrow down/></a></nav>
      </header>
      <main>
        <section className={s.hero} id="carbon-writing" aria-labelledby="carbon-title">
          <div className={s.intro}><h1 id="carbon-title">Keep that thought.</h1>
            <p>A writing desk for your second brain. Catch a loose thought, link it to another, and file it for later.</p>
            <button className={s.write} onClick={startWriting}>Start writing <Arrow/></button>
          </div>
          <div className={s.instrument} ref={machine} data-ink={desk.ink} data-shift={shift}>
            <div ref={paper} className={s.sheetHolder}>
              <div className={s.sheet}>
                <div className={s.paperHead}><span>Memorandum</span><Stamp/></div>
                <div className={s.paperMeta}><span>Carbon writing desk</span><span>Nº {folio(currentNumber)}</span></div>
                <div className={s.inputZone}>
                  <div ref={mirror} className={s.inkMirror} aria-hidden="true"><PaintedInk page={desk.draft}/><span aria-hidden="true">{"\u200b"}</span></div>
                  <textarea ref={area} className={s.field} aria-label="Type your note on the paper" spellCheck={false}
                    placeholder="Today I noticed…" value={desk.draft.text} onChange={input} onSelect={updatePitch}
                    onScroll={e=>{if(mirror.current) mirror.current.scrollTop=e.currentTarget.scrollTop;}}
                    onKeyDown={e=>{
                      if (e.nativeEvent.isComposing || e.key==="Process") return;
                      if ((e.ctrlKey||e.metaKey) && e.key==="Enter") {e.preventDefault();file();return;}
                      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length===1 || ["Enter","Backspace","Delete","Shift"].includes(e.key))) {
                        lastInput.current=e.key;strike(e.key);
                      }
                    }} onKeyUp={()=>{lastInput.current="";}} onCompositionStart={()=>{lastInput.current="";}}/>
                </div>
              </div>
            </div>
            {outgoing && <div className={s.outgoing} ref={transfer} aria-hidden="true"><span>Filed</span><b>{titleOf(outgoing)}</b><small>Sheet Nº {folio(outgoing.number)}</small></div>}
            <div className={s.machineBase}>
              <Machinery svgRef={svg} actions={actions}/>
              <button className={s.lever} ref={lever} onClick={file} title="File sheet (Ctrl or Command + Enter)" aria-label="Pull carriage return lever to file sheet">
                <span className={s.leverLabel}>File sheet</span><Lever/></button>
            </div>
            <button className={s.ribbon} aria-label="Red ink ribbon" aria-pressed={desk.ink==="r"} onClick={()=>setDesk(prev=>({...prev,ink:prev.ink==="b"?"r":"b"}))}>
              <span className={s.swatch}><i/></span><span>{desk.ink==="r"?"Red":"Black"} ribbon</span>
            </button>
          </div>
          <div className={s.feedback} role="status" aria-live="polite">{notice}</div>
        </section>
        <section className={s.archive} ref={archive} id="carbon-archive" aria-labelledby="carbon-archive-title">
          <div className={s.archiveHead}><h2 id="carbon-archive-title">The paper archive<span>.</span></h2><span>{desk.sheets.length} filed sheets</span></div>
          {tagFilter && <div className={s.filterLine}><span>Filed under {tagFilter}</span><button onClick={()=>setTagFilter("")}>Show all sheets <span aria-hidden="true">×</span></button></div>}
          <div className={s.files}>{desk.sheets.filter(n=>!tagFilter||citations(n.text).includes(tagFilter)).map(sheet=>
            <ArchiveSheet key={sheet.id} sheet={sheet} actions={actions}/>)}</div>
          <a className={s.back} href="#carbon-writing">Back to the writing desk <span aria-hidden="true">↑</span></a>
        </section>
      </main>
    </div>
    <IterationSwitcher current={3} theme="dark" label="Typewriter"/>
  </div>;
}
