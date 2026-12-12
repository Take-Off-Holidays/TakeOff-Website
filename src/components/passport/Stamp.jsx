import { useId } from 'react';

export default function Stamp({ data }) {
  const id = useId();
  const labelWidth = Math.min(250, data.label.length * 7);
  const rectangle = data.type === 'domestic';
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220" aria-hidden="true" color={data.ink}>
      <defs>
        <path id={id + '-arc'} d="M59 105a61 61 0 1 1 122 0" />
        <filter id={id + '-edge'} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="1.65" />
        </filter>
      </defs>
      <g fill="currentColor" textAnchor="middle" filter={`url(#${id}-edge)`}>
        <g className="stamp-border" fill="none" stroke="currentColor">
          {rectangle ? <path d="M23 41h194v14q-13 0-13 13v82q0 13 13 13v15H23v-15q13 0 13-13V68q0-13-13-13Z" strokeWidth="5" />
            : <><circle cx="120" cy="106" r="94" strokeWidth="5" /><circle cx="120" cy="106" r={data.type === 'multi-city' ? 84 : 88} strokeWidth={data.type === 'multi-city' ? 3 : 1} /></>}
        </g>
        {rectangle ? <text className="stamp-label" x="120" y="79" fontFamily="sans-serif" fontSize="12" fontWeight="bold" textLength={Math.min(150, labelWidth)} lengthAdjust="spacingAndGlyphs">{data.label}</text>
          : <text className="stamp-label" fontFamily="sans-serif" fontSize={labelWidth > 170 ? 10 : 13} fontWeight="bold">
            <textPath href={`#${id}-arc`} startOffset="50%" textLength={Math.min(176, labelWidth)} lengthAdjust="spacingAndGlyphs">{data.label}</textPath>
          </text>}
        {!rectangle && <path d="M28 98h184M28 119h184" fill="none" stroke="currentColor" strokeWidth=".65" />}
        <text x="120" y="113" fontSize={data.title.length > 12 ? 16 : 22} fontWeight="900" fontFamily="Rockwell, Georgia, serif">{data.title}</text>
        <g className="stamp-date" fontFamily="monospace" fontSize="13" fontWeight="bold">
          {[...data.date].map((digit, index) => <text key={index} x={120 + (index - (data.date.length - 1) / 2) * 10} y="138">{digit}</text>)}
        </g>
        <g className="stamp-plane">
          <circle cx="120" cy="158" r="12" fill="none" stroke="currentColor" />
          <text x="120" y="163" fontSize="15">{'\u2708\ufe0e'}</text>
        </g>
        <text x="120" y="187" fontFamily="monospace" fontSize="9">{data.edition}</text>
      </g>
    </svg>
  );
}
