import { memo } from 'react';

// Shared silhouettes. A family's motif is stable; the arrangement is seeded by
// the move sequence so even similarly named lines have their own landscape.
const motifs = {
  paris: 'M140 89Q169 60 174 6H177Q182 60 211 89H195Q175 52 156 89ZM150 65H201V70H150ZM162 43H189V47H162ZM169 14H182V18H169Z',
  coast: 'M0 95L83 60L133 53L173 22L187 25L216 50L300 87V103H0ZM171 17Q153 13 155 6Q176 -3 183 15Q192 4 204 12Q200 17 186 19Z',
  london:'M112 92V60H118V53H124V60H137V52H143V60H166V31H162L176 1L190 31H186V85H198V53H205V60H220V51H226V90ZM167 51H185V54H167Z',
  mill:'M157 88L164 37L177 29L190 37L197 88ZM173 42L144 12L152 5L180 39L210 10L217 18L183 46L210 70L202 77L176 49L148 76L142 68Z',
  palace:'M112 85V53H121V37L127 22L133 37V53H152V47Q134 34 166 15L174 4L181 15Q214 34 196 47V53H216V37L222 22L228 37V53H237V85Z',
  castle:'M112 88V40H118V46H124V40H130V46H136V40H142V61H155V30H149L170 7L191 30H185V61H208V42H214V48H220V42H226V48H232V42H238V91Z',
  peaks:'M0 86L63 37L105 63L169 9L220 51L247 26L300 75V102H0Z',
  pines:'M140 90L157 65H146L162 42H154L174 6L196 42H187L203 65H192L210 90ZM101 90L116 66H107L127 30L146 66H138L152 90Z',
  sail:'M119 72L173 16V72ZM179 5Q213 26 226 72H179ZM106 77H245L224 93H122Z',
};
const themes=[[/french|paris/i,'paris'],[/english|london|british/i,'london'],[/sicilian/i,'coast'],[/dutch/i,'mill'],[/indian|benoni|russian|moscow/i,'palace'],[/scotch|ruy l[oó]pez|spanish|queen|king/i,'castle'],[/scandinavian|danish|nordic/i,'sail'],[/alpine|austrian|swiss/i,'peaks']];
function seed(text){let n=0;for(const char of text)n=(Math.imul(31,n)+char.charCodeAt(0))>>>0;return n;}
export default memo(function OpeningScene({name,id}){
  const family=name.includes('London System')?'London System':name.split(':')[0];
  const motif=themes.find(([pattern])=>pattern.test(family))?.[1]||['peaks','pines','sail','castle'][seed(family)%4];
  const n=seed(id), shift=n%55-23;
  const village=!['coast','sail','peaks','pines'].includes(motif);
  return <svg className="it-sky" viewBox="0 0 300 114" aria-hidden="true" fill="currentColor">
    <circle cx={45+(n>>>6)%57} cy={42+(n>>>10)%26} r={24+(n>>>16)%17} opacity=".19"/>
    <path d={`M0 74Q54 ${14+n%34} 124 70T244 46L300 58V114H0Z`} opacity=".1"/>
    <path d="M0 51Q49 78 142 66T300 48V114H0Z" opacity=".15"/>
    <g transform={`translate(${(n>>>8)%60} ${(n>>>12)%16})`} stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" fill="none"><path d="M20 12q6 0 10 5q3-7 11-7M7 25q5-1 8 3q2-5 7-5M53 22q4 0 8 4q2-5 7-6"/></g>
    <g transform={`translate(${shift} 0)`}><path fillRule="evenodd" d={motifs[motif]} opacity=".8"/>
      {motif==='london'&&<><circle cx="176" cy="41" r="7" fill="var(--canvas)"/><path d="M176 36V41L180 43" stroke="currentColor" strokeWidth="2" fill="none"/></>}
      {motif==='peaks'&&<path d="M135 38L169 9L201 36L177 26L169 35L160 23Z" fill="var(--canvas)"/>}
      {village&&<path d="M163 67v6m8-6v6m8-6v6m8-6v6" stroke="var(--canvas)" strokeWidth="3"/>}
    </g>
    {Array.from({length:11},(_,i)=>{const y=69+((n>>>(i*2))%24);return <g key={i} transform={`translate(${i*29} ${y})`}>
      {village||motif==='coast'?<><path d="M0 40V6L14 -2L31 6V40Z" opacity={i%2?.82:.66}/><path d="M6 10v4m7-4v4m7-4v4" stroke="var(--canvas)" strokeWidth="2.6"/></>:motif!=='sail'&&<path d="M0 42L13 -10L25 42Z" opacity=".73"/>}
    </g>})}
    <path d={`M0 ${83+n%16}Q70 114 169 94T300 94V114H0Z`}/>
    {['sail','coast'].includes(motif)&&<path d="M14 102h44m26 5h55m41-6h48m15 5h30" stroke="var(--canvas)" opacity=".67" strokeWidth="2"/>}
  </svg>;
});
