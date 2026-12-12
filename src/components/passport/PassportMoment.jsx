import Passport from './Passport';
import SuccessPanel from './SuccessPanel';
import useTimeline, { revealEasing, timelineStyles } from './useTimeline';
import './passport.css';

function stampData(booking, receipt) {
  const colors = { beach: '#075d57', nature: '#285333', city: '#792d46', mountains: '#3e3876', snow: '#3e3876' };
  const date = booking?.departDate || (receipt ? new Date(receipt.date * 1000).toISOString().slice(0, 10) : '');
  return {
    ink: colors[booking?.mood] || '#1e40af',
    type: booking?.tripType,
    label: booking ? [booking.destination, booking.country].filter(Boolean).join(' · ').toUpperCase() : 'TAKEOFF HOLIDAYZ · VERIFIED PAYMENT',
    title: booking ? 'CONFIRMED' : 'PAYMENT RECEIVED',
    date: date.slice(0, 10),
    edition: (booking?.bookingRef || receipt?.paymentId || '').slice(-4).toUpperCase(),
  };
}

export default function PassportMoment({ booking, receipt, close, invoice, sharePayment, anotherPayment, error }) {
  const timeline = useTimeline();
  const data = stampData(booking, receipt);

  return (
    <div className="passport-moment" data-finished={timeline.finished} data-instant={timeline.instant}
      style={{ ...timelineStyles, '--ink': data.ink, '--passport-ease': revealEasing }}>
      <div className="passport-controls">
        {timeline.canSkip && !timeline.finished && <button type="button" onClick={timeline.skip}>Skip</button>}
        {close && <button type="button" className="passport-close" aria-label="Close confirmation" onClick={close}>×</button>}
      </div>
      {!timeline.finished && <h2 className="sr-only" id="payment-title">{booking ? 'Booking confirmed' : 'Payment received'}</h2>}
      {!timeline.instant && <div className="passport-poppers" aria-hidden="true">
        {[-1, 1].map((side) => (
          <div key={side} className="passport-popper" data-side={side === 1 ? 'left' : 'right'}>
            {Array.from({ length: 50 }, (_, index) => {
              const angle = (index / 49 - .5) * 1.8 + side * .035;
              const distance = 12 + (index * 11 % 25);
              return <i key={index} style={{
                '--travel-x': `${side * distance * Math.cos(angle)}vmin`,
                '--travel-y': `${distance * Math.sin(angle)}vmin`,
                '--spin': `${side * (115 + index * 39)}deg`,
                '--delay': `${(index * 17 % 130) + (side === -1 ? 26 : 0)}ms`,
                '--duration': `${900 + (index * 23 % 260)}ms`,
              }} />;
            })}
          </div>
        ))}
      </div>}
      <div className="passport-layout">
        <Passport booking={booking} payerName={receipt?.payerName} data={data} finished={timeline.finished} recordRef={timeline.recordRef} />
        {timeline.finished && <SuccessPanel booking={booking} receipt={receipt} invoice={invoice} sharePayment={sharePayment}
          anotherPayment={anotherPayment} />}
      </div>
      {error && <p className="passport-error" role="alert">{error}</p>}
      <div className="passport-brand" aria-hidden="true">
        <img src="/logoimg.png" alt="" />
        <span>TakeOff Holidayz</span>
      </div>
    </div>
  );
}
