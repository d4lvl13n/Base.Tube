'use client';
import Image from 'next/image';
import {useState} from 'react';
import s from './plugin.module.css';

export default function Gallery({fr}:{fr:boolean}) {
  const [picked,select]=useState(1);
  const versions=['A','B','C'];
  const notes=fr?['Le prix se lit avant les tasses.','La durée peut masquer le deuxième prix.','Le « 10× » attire le regard. Le titre doit expliquer la différence.']:
    ['The prices stand out above the cups.','The duration badge can cover the second price.','“10×” stands out. The title needs to explain the difference.'];
  return <div className={s.gallery}>
    <div className={s.caption}>{fr?'Exemple interactif':'Interactive example'}<span>16:9</span></div>
    <div className={s.sample}>
      <Image priority width={1280} height={720} src={'/images/plugin/coffee-'+versions[picked]+'.png'}
        alt={(fr?'Deux cafés, variante ':'Two coffees, version ')+versions[picked]}/>
      <span>12:48</span>
    </div>
    <div role="group" aria-label={fr?'Choisir une miniature':'Choose a thumbnail'} className={s.choices}>
      {versions.map((letter,i)=><button type="button" key={letter} onClick={()=>select(i)} aria-pressed={i===picked}>
        <Image width={184} height={104} alt="" src={'/images/plugin/coffee-'+letter+'.png'}/><b>{letter}</b>
      </button>)}
    </div>
    <p aria-live="polite">{notes[picked]}</p>
    <a download href={'/images/plugin/coffee-'+versions[picked]+'.png'}>{fr?'Télécharger la variante':'Download sample'} {versions[picked]} ↓</a>
  </div>;
}
