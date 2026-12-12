import { useState } from 'react';
import RouteMap from './RouteMap';
import Stamp from './Stamp';

export default function Passport({ booking, payerName, data, finished, recordRef }) {
  const [press, setPress] = useState(0);

  return (
    <div ref={recordRef} className="passport-stage" onPointerMove={(event) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      event.currentTarget.style.setProperty('--shadow-x', `${(x - .5) * 18}px`);
    }}>
      <svg className="passport-flight-trail" viewBox="0 0 700 110" aria-hidden="true">
        <path d="M2 100C106 20 156 119 271 77S407 3 507 23s95 37 191-18" fill="none" stroke="currentColor" strokeDasharray="4 5" />
        <path d="m-24-4 17 1 14-15 5 1-7 15 16 2q9 2 4 6L5 8l-9 16-5-1 3-15-12-3-6 5-3-1 4-8-5-6Z" fill="currentColor" transform="translate(501 22) rotate(-20)" />
      </svg>
      <div className="passport-book">
        <div className="passport-page passport-left" aria-hidden="true">
          <span className="passport-kicker">TAKEOFF HOLIDAYZ</span>
          <span className="passport-book-title">{booking ? 'Booking' : 'Payment'}<br />Record</span>
          <svg className="passport-skyline" viewBox="0 0 320 142" aria-hidden="true">
            <g fill="none" stroke="currentColor" opacity=".5">
              <circle cx="77" cy="100" r="75" /><ellipse cx="77" cy="100" rx="44" ry="75" />
              <ellipse cx="77" cy="100" rx="18" ry="75" />
              <path d="M2 100h150M12 64q65 23 130 0M12 135q65-23 130 0" />
            </g>
            <g fill="currentColor">
              <path d="M28 135h22v-25h-5v-7h-4l-2-9-2 9h-4v7h-5zm31 0h15v-12h-3v-6h-9v6h-3zm22 0h37l-6-6c-6-8-10-26-12-54v-7h-2v7c-2 28-6 46-12 54zm17-29h2l3 10h-8zm-5 15h13l3 7H90zm-4 11q10-12 20 0z" fillRule="evenodd" />
              <path d="M126 135h25v-45h-4v-9h-3l-5-17-5 17h-4v9h-4zm9-35a4 4 0 1 1 8 0 4 4 0 1 1-8 0zm30 35h68v-22l-11-8-22-3-21 4-14 8zm8-5v-8h5v8zm11 0v-11h5v11zm11 0v-12h5v12zm11 0v-12h5v12zm11 0v-11h5v11z" fillRule="evenodd" />
              <path d="M240 99q23 5 50 0l-3 6h-44zm3 11h43v4h-43zm6-6h4v31h-4zm27 0h4v31h-4zm-253 31h276v1H23z" />
            </g>
          </svg>
          {payerName ? (
            <div className="passport-holder">
              <span>Paid by</span>
              <strong>{payerName}</strong>
            </div>
          ) : (
            <>
              <div className="passport-photo"><i /><b /></div>
              {booking && <strong className="passport-name">{booking.firstName}</strong>}
            </>
          )}
          <div className="passport-micro">TRAVEL RECORD · TAKEOFF HOLIDAYZ</div>
        </div>
        <div className="passport-page passport-right">
          <div className="passport-page-design" aria-hidden="true">
            <span className="passport-kicker">TRAVEL RECORD</span>
            <svg className="passport-security-lines" viewBox="0 0 200 270" preserveAspectRatio="none" aria-hidden="true">
              {Array.from({ length: 30 }, (_, index) => (
                <path key={index} transform={`translate(0 ${index * 10 - 22})`}
                  d="M-10 4C30-29 53 30 91 16s55-39 87-21 30 10 48-8" />
              ))}
            </svg>
            <RouteMap booking={booking} />
          </div>
          <button type="button" className="passport-impression" disabled={!finished} aria-label="Press the stamp again"
            onClick={(event) => {
              setPress((count) => count + 1);
              if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
                event.currentTarget.animate([
                  { transform: 'rotate(-7deg) scale(1)' },
                  { transform: 'rotate(-7deg) scale(.95)', offset: .35 },
                  { transform: 'rotate(-7deg) scale(1)' },
                ], { duration: 220, easing: 'ease-out' });
              }
            }}>
            <Stamp data={data} />
            {press > 0 && <span className="passport-puff" key={press} />}
          </button>
        </div>
      </div>
      <div className="passport-impact" aria-hidden="true" />
    </div>
  );
}
