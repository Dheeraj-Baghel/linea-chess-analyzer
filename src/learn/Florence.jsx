// A small two-tone chapter illustration. All inks follow the app theme.
export default function Florence(){
  return <svg className="it-sky" viewBox="0 0 300 114" aria-hidden="true" fill="currentColor">
    <circle cx="93" cy="63" r="39" opacity=".18"/>
    <path opacity=".11" d="M0 85Q28 50 74 66T140 68Q170 51 201 69T254 59L300 46V114H0Z"/>
    <path opacity=".17" d="M0 64Q55 70 86 90Q166 54 244 82L300 65V114H0Z"/>
    <g stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round"><path d="M38 33q6-1 9 4q2-6 9-7M51 46q4-2 7 2q1-4 5-5M119 19q5-2 8 3q2-5 7-5"/></g>
    <g opacity=".7"><path d="M147 85V61H213V85M145 59Q146 35 176 18H184Q212 35 215 59ZM176 17V10L180 2L184 10V17Z"/>
    <path d="M222 84V35H220V29H241V35H239V84Z M221 27L230 16L240 27Z M91 90V57H88V51H92V54H95V51H99V54H102V51H106V57H103V90Z"/></g>
    <g fill="none" stroke="var(--canvas)" strokeWidth="2"><path d="M178 18Q158 38 157 60M180 18V60M182 18Q202 40 203 60M222 37H239M222 51H239M222 66H239M227 42V48M234 42V48M227 56V63M234 56V63M96 63V69"/><path strokeWidth="4" d="M154 68h1m12 0h1m11 0h2m12 0h1m11 0h1"/></g>
    <path d="M0 100L25 93V83L42 74L59 83V91H65V84L76 77L89 84V89L111 83V78L124 70L139 78V83L155 73L170 83H179V78L194 70L209 78V86L226 81L251 90L275 83L300 89V114H0Z" opacity=".84"/>
    {[12,24,263,279,292].map((x,i)=><path key={x} d={`M${x} 100q-9 -5 0 -${i%2?52:36}q9 ${i%2?47:31} 0 ${i%2?52:36}`}/>)}
    <path d="M0 94Q58 122 137 99T300 93V114H0Z"/><path d="M32 88v4m8-4v4m8-4v4m72-10v4m8-4v4m24-2v4m8-4v4m29-9v4m8-4v4" stroke="var(--canvas)" strokeWidth="3"/>
  </svg>;
}
