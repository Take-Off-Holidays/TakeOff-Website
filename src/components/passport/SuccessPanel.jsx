import { useEffect, useRef, useState } from 'react';
import { download, formatAmount } from '../paymentReceipt';

const day = 86400000;

function addToCalendar(booking) {
  const escape = (value) => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const end = new Date(Date.parse(booking.returnDate || booking.departDate) + day);
  const date = (value) => value.slice(0, 10).replaceAll('-', '');
  const contents = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TakeOff Holidayz//Passport Moment//EN', 'BEGIN:VEVENT',
    `UID:${escape(booking.bookingRef)}@takeoffholidayz.in`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${date(booking.departDate)}`,
    `DTEND;VALUE=DATE:${date(end.toISOString())}`,
    `SUMMARY:${escape(`Trip to ${booking.destination}`)}`,
    `LOCATION:${escape([booking.destination, booking.country].filter(Boolean).join(', '))}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  download(new Blob([contents], { type: 'text/calendar' }), 'takeoff-itinerary.ics');
}

export default function SuccessPanel({ booking, receipt, sharePayment, invoice, anotherPayment }) {
  const primary = useRef(null);
  const itinerary = useRef(null);
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [today] = useState(() => new Date().toLocaleDateString('en-CA'));
  const days = booking ? Math.max(0, Math.round((Date.parse(booking.departDate) - Date.parse(today)) / day)) : 0;

  useEffect(() => { primary.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (expanded) itinerary.current?.focus(); }, [expanded]);

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(booking.bookingRef);
      setNotice('Booking reference copied.');
    } catch {
      setNotice('Select the booking reference to copy it.');
    }
  }

  return (
    <div className={`passport-panel${booking ? '' : ' passport-payment-panel'}`}>
      <svg className="passport-confirm-check" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
        <path pathLength="1" d="m14 24 7 7 13-14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div aria-live="polite">
        <h2 id="payment-title" className={booking ? undefined : 'payment-heading'}>{booking ? `You're cleared for takeoff, ${booking.firstName}.` : 'Payment received'}</h2>
        <p>{booking ? `Your adventure to ${booking.destination} is officially booked.` : 'Thank you for flying with TakeOff Holidayz.'}</p>
      </div>
      {booking ? (
        <>
          <p className="passport-countdown">
            <strong className="sr-only">{days}</strong>
            <span className="passport-reels" aria-hidden="true">
              {[...String(days)].map((digit, index) => (
                <span className="passport-reel" key={index}>
                  <span style={{ '--stop': digit }}>
                    {Array.from({ length: 10 }, (_, value) => <span key={value}>{value}</span>)}
                  </span>
                </span>
              ))}
            </span>{' '}{days === 1 ? 'day' : 'days'} until departure
          </p>
          <dl className="passport-summary">
            <div><dt>Destination</dt><dd>{[booking.destination, booking.country].filter(Boolean).join(', ')}</dd></div>
            <div><dt>Dates</dt><dd>{booking.departDate}{booking.returnDate && ` – ${booking.returnDate}`}</dd></div>
            <div><dt>Travelers</dt><dd>{booking.travelers}</dd></div>
            <div><dt>Booking reference</dt><dd>{booking.bookingRef} <button type="button" onClick={copyReference} aria-label="Copy booking reference">⧉</button></dd></div>
          </dl>
          <div className="passport-actions">
            {booking.itineraryUrl ? <a ref={primary} href={booking.itineraryUrl}>View Itinerary</a> :
              <button ref={primary} type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>View Itinerary</button>}
            <button type="button" onClick={() => addToCalendar(booking)}>Add to Calendar</button>
          </div>
          {expanded && <section ref={itinerary} tabIndex={-1} className="passport-itinerary" aria-label="Itinerary">
            <p>Departure on <time>{booking.departDate}</time></p>
            <p>{booking.origin} → {booking.destination}</p>
            {booking.returnDate && <p>Return on <time>{booking.returnDate}</time></p>}
          </section>}
        </>
      ) : (
        <>
          {receipt.payerName && <p className="passport-ref mt-3">Paid by <strong>{receipt.payerName}</strong></p>}
          <p className="passport-countdown"><strong>{formatAmount(receipt.amount)}</strong></p>
          <p className="passport-ref">Payment ID {receipt.paymentId}</p>
          <div className="passport-actions">
            <button ref={primary} type="button" onClick={invoice}>Download invoice (PDF)</button>
            <button type="button" onClick={sharePayment}>Share screenshot</button>
          </div>
        </>
      )}
      {anotherPayment && <div className="passport-links">
        <button type="button" onClick={anotherPayment}>Make another payment</button>
      </div>}
      <p role="status">{notice}</p>
    </div>
  );
}
