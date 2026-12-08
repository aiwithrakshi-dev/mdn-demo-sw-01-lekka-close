// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import {useRef,type ReactNode} from 'react';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {Flip} from 'gsap/Flip';
import {DrawSVGPlugin} from 'gsap/DrawSVGPlugin';
import {dur,ease,distance,stagger} from './tokens';
gsap.registerPlugin(useGSAP,Flip,DrawSVGPlugin);
export function Reveal({children,className='',replayKey}:{children:ReactNode;className?:string;replayKey?:string|number}){const ref=useRef<HTMLDivElement>(null);useGSAP(()=>{const media=gsap.matchMedia();media.add('(prefers-reduced-motion: no-preference)',()=>{gsap.from(ref.current,{opacity:0,y:distance.sm,duration:dur.md,ease:ease.enter});});return()=>media.revert();},{scope:ref,dependencies:[replayKey]});return <div ref={ref} className={className}>{children}</div>;}
export function Stagger({children,className=''}:{children:ReactNode;className?:string}){const ref=useRef<HTMLDivElement>(null);useGSAP(()=>{const media=gsap.matchMedia();media.add('(prefers-reduced-motion: no-preference)',()=>{if(ref.current)gsap.from(Array.from(ref.current.children).slice(0,12),{opacity:0,y:distance.sm,duration:dur.md,stagger,ease:ease.enter});});return()=>media.revert();},{scope:ref});return <div ref={ref} className={className}>{children}</div>;}
export function Stamp(){const ref=useRef<HTMLDivElement>(null);useGSAP(()=>{const media=gsap.matchMedia();media.add('(prefers-reduced-motion: no-preference)',()=>{gsap.from(ref.current,{opacity:0,scale:1.15,rotation:-6,duration:dur.lg,ease:ease.emphasis});});return()=>media.revert();},{scope:ref});return <div ref={ref} className="ready-stamp">Ready to file</div>;}
export function DrawLine(){const ref=useRef<SVGSVGElement>(null);useGSAP(()=>{const media=gsap.matchMedia();media.add('(prefers-reduced-motion: no-preference)',()=>{gsap.from('path',{drawSVG:'0%',duration:dur.md,ease:ease.enter});});return()=>media.revert();},{scope:ref});return <svg ref={ref} width="48" height="16" aria-hidden="true"><path d="M0 8H48" fill="none" stroke="currentColor"/></svg>;}
export {gsap,Flip};
