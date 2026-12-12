import { useId } from 'react';

export default function RouteMap({ booking }) {
  const mask = useId();
  // Coordinates are optional. Without them the map shows a schematic route.
  const project = ([lng, lat]) => [((lng + 180) / 360) * 284 + 8, ((90 - lat) / 180) * 164 + 12];
  const [x1, y1] = booking?.originCoordinates ? project(booking.originCoordinates) : [42, 119];
  const [x2, y2] = booking?.destinationCoordinates ? project(booking.destinationCoordinates) : [257, 82];
  const route = `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(8, Math.min(y1, y2) - 66)} ${x2} ${y2}`;
  return (
    <svg className="passport-map" viewBox="0 0 300 190" aria-hidden="true">
      {booking && <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="190">
          <path className="passport-route-reveal" d={route} pathLength="1" fill="none" stroke="white" strokeWidth="7" />
        </mask>
      </defs>}
      <g className="passport-land">
        <path d="M13 55 24 36 47 35 64 20 93 22 104 35 93 46 103 52 96 65 80 63 68 74 72 86 81 91 75 97 59 90 44 77 24 74ZM82 96l22 2 23 19-10 22-14 13-10 24-9-8 4-22-11-23Z" />
        <path d="M107 23l29-12 16 10-10 22-24 8ZM143 65l10-17 17-5 5-15 22 3 13-7 19 9 28-3 25 12-10 17-22 4-13 24-16 8-11 25-11-20-14-11-12-4-14 7-14-10Zm7 25 16 1 20 17-7 20-15 26-9-7-3-21-13-16Zm76 41 19-10 23 7 14 17-12 13-27-10-17-1Z" />
      </g>
      {booking && <g className="passport-route">
        <path d={route} mask={`url(#${mask})`} pathLength="1" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray=".026 .02" />
        <circle cx={x1} cy={y1} r="4" fill="currentColor" />
        <circle className="passport-ripple" cx={x2} cy={y2} r="8" fill="none" stroke="currentColor" />
        <circle className="passport-destination" cx={x2} cy={y2} r="4" fill="currentColor" />
        <text className="passport-plane" style={{ offsetPath: `path('${route}')` }} x="-7" y="5" fill="currentColor">✈</text>
      </g>}
    </svg>
  );
}
