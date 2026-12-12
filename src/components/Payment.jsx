import { useEffect, useRef, useState } from 'react';
import { createScreenshot, download, formatAmount } from './paymentReceipt';
import { downloadInvoice } from './paymentInvoice';
import { isPaymentEmail } from '../paymentEmail';
import Loading from './Loading';
import './Payment.css';
import PassportMoment from './passport/PassportMoment';

let checkoutScript;

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  checkoutScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      checkoutScript = undefined;
      reject(new Error('Could not load Razorpay Checkout. Please try again.'));
    };
    document.head.append(script);
  });
  return checkoutScript;
}

async function paymentRequest(body) {
  const response = await fetch('/api/payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.orderId) throw new Error(result.error || 'The payment service is unavailable.');
  return result;
}

function PaymentRetry({ title, message, amount, reference, actionLabel, action, edit, close }) {
  const primary = useRef(null);
  useEffect(() => { primary.current?.focus({ preventScroll: true }); }, []);

  return (
    <section className="payment-retry-scene">
      <div className="payment-card payment-retry-card">
        <button type="button" className="payment-close" aria-label="Close payment" onClick={close}>&times;</button>
        <div className="payment-retry-brand">
          <img src="/logoimg.png" alt="" />
          <span>TakeOff Holidayz</span>
        </div>
        <div className="payment-retry-mark" aria-hidden="true">!</div>
        <h2 id="payment-title" className="payment-heading">{title}</h2>
        <p role="status" className="payment-retry-message">{message}</p>
        <dl className="payment-retry-details">
          {Number.isSafeInteger(amount) && <div><dt>Amount</dt><dd>{formatAmount(amount)}</dd></div>}
          {reference && <div><dt>Payment reference</dt><dd>{reference}</dd></div>}
        </dl>
        <button type="button" ref={primary} className="payment-action" onClick={action}>{actionLabel}</button>
        {edit && <button type="button" className="payment-retry-edit" onClick={edit}>Edit payment details</button>}
      </div>
    </section>
  );
}

export default function Payment() {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [problem, setProblem] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [screenshot, setScreenshot] = useState(null);
  const checkingPayment = busy && Boolean(pending);
  const showRetry = !busy && Boolean(problem || pending);

  function close() {
    dialog.current.close();
    setProblem(null);
    if (receipt) {
      setReceipt(null);
      setScreenshot(null);
      setName('');
      setEmail('');
      setAmount('');
      setError('');
    }
    trigger.current.focus();
  }

  async function verify(details) {
    setBusy(true);
    setError('');
    try {
      const result = await paymentRequest({ action: 'verify', ...details });
      setScreenshot(await createScreenshot(result).catch(() => null));
      setReceipt(result);
      setPending(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function start(event) {
    event.preventDefault();
    if (busy || pending) return;
    const payerName = name.trim().replace(/\s+/g, ' ');
    const payerEmail = email.trim();
    const value = amount.trim();
    const [rupees, fraction = ''] = value.split('.');
    const paise = Number(rupees + fraction.padEnd(2, '0'));
    const errors = {};
    if (!payerName) errors.name = 'Enter your name.';
    if (!isPaymentEmail(payerEmail)) errors.email = 'Enter a valid email address.';
    if (!/^\d+(\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(paise) || paise < 100) {
      errors.amount = 'Enter an amount of at least ₹1 with up to two decimal places.';
    }
    setFieldErrors(errors);
    setError('');
    const firstInvalidField = Object.keys(errors)[0];
    if (firstInvalidField) {
      const fields = { name: 'payerName', email: 'payerEmail', amount: 'amount' };
      event.currentTarget.elements.namedItem(fields[firstInvalidField]).focus();
      return;
    }

    await openCheckout({ amount: paise, payerName, payerEmail });
  }

  async function openCheckout(details) {
    setBusy(true);
    setProblem(null);
    let attempt = details;
    try {
      await loadCheckout();
      const order = details.order ?? await paymentRequest({
        action: 'order', amount: details.amount, payerName: details.payerName, payerEmail: details.payerEmail,
      });
      attempt = { ...details, order };
      let verifying = false;
      let dismissed = false;
      let checkoutFailure;
      function showProblem(kind, message, reference) {
        setProblem({ kind, message, reference, attempt });
        setBusy(false);
        if (!dialog.current.open) dialog.current.showModal();
      }

      const checkout = new window.Razorpay({
        key: order.key,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'TakeOff Holidayz',
        prefill: { name: details.payerName, email: details.payerEmail },
        theme: { color: '#2563eb' },
        retry: { enabled: false },
        handler(response) {
          verifying = true;
          setProblem(null);
          const verification = {
            orderId: order.orderId,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          };
          setPending({ ...verification, amount: order.amount });
          if (!dialog.current.open) dialog.current.showModal();
          void verify(verification);
        },
        modal: {
          ondismiss() {
            if (verifying) return;
            dismissed = true;
            if (checkoutFailure) {
              showProblem('failed', checkoutFailure.message, checkoutFailure.reference);
            } else {
              showProblem('closed', 'Checkout was closed before we received a payment confirmation.');
            }
          },
        },
      });
      checkout.on('payment.failed', (result) => {
        if (verifying) return;
        checkoutFailure = {
          message: result?.error?.description || 'Razorpay could not complete this payment. You can try again.',
          reference: result?.error?.metadata?.payment_id,
        };
        if (dismissed) {
          const { message, reference } = checkoutFailure;
          setProblem((current) => current?.attempt === attempt
            ? { ...current, kind: 'failed', message, reference }
            : current);
        }
      });
      dialog.current.close();
      checkout.open();
    } catch (failure) {
      setProblem({ kind: 'unavailable', message: failure.message, attempt });
      setBusy(false);
      if (!dialog.current.open) dialog.current.showModal();
    }
  }

  async function share() {
    setError('');
    try {
      const file = screenshot ?? await createScreenshot(receipt);
      const data = { files: [file] };
      if (screenshot && navigator.canShare?.(data)) {
        await navigator.share(data);
      } else {
        download(file, file.name);
      }
    } catch (failure) {
      if (failure.name !== 'AbortError') setError('Could not share the screenshot. Try again.');
    }
  }

  async function invoice() {
    setError('');
    try {
      await downloadInvoice(receipt);
    } catch {
      setError('Could not download the invoice. Please try again.');
    }
  }

  return (
    <>
      <button ref={trigger} type="button" className="rounded-full bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-blue-800 whitespace-nowrap"
        onClick={() => { setError(''); setFieldErrors({}); dialog.current.showModal(); }}>
        Pay Now
      </button>
      <dialog ref={dialog} className={`payment-dialog ${receipt ? 'payment-success' : ''} ${checkingPayment ? 'payment-verifying' : ''} ${showRetry ? 'payment-retry' : ''}`} aria-labelledby="payment-title"
        onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}>
        {receipt ? (
          <PassportMoment receipt={receipt} close={close} error={error}
            invoice={invoice} sharePayment={share}
            anotherPayment={close} />
        ) : checkingPayment ? (
          <Loading label="Checking payment…" labelId="payment-title" />
        ) : pending ? (
          <PaymentRetry title="Payment confirmation pending"
            message={error || 'We are still checking this payment with Razorpay.'}
            reference={pending.paymentId} amount={pending.amount} actionLabel="Check payment status"
            action={() => verify(pending)} close={close} />
        ) : problem ? (
          <PaymentRetry title={{ failed: 'Payment unsuccessful', closed: 'Checkout closed', unavailable: 'Checkout unavailable' }[problem.kind]}
            message={problem.message} reference={problem.reference} amount={problem.attempt.amount}
            actionLabel="Retry payment" action={() => openCheckout(problem.attempt)}
            edit={() => setProblem(null)} close={close} />
        ) : (
          <section className="payment-card">
            <button type="button" onClick={close} disabled={busy} aria-label="Close payment"
              className="payment-close">&times;</button>
            <form onSubmit={start} noValidate>
              <h2 id="payment-title" className="payment-heading">Pay TakeOff Holidayz</h2>
                  <div className="payment-field">
                    <label htmlFor="payment-name">Full name</label>
                    <input id="payment-name" name="payerName" autoComplete="name" value={name}
                      onChange={(event) => { setName(event.target.value); setFieldErrors((previous) => ({ ...previous, name: undefined })); }}
                      aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'payment-name-error' : undefined}
                      required maxLength={100} disabled={busy} placeholder="Enter your name" />
                    {fieldErrors.name && <p id="payment-name-error" role="alert">{fieldErrors.name}</p>}
                  </div>
                  <div className="payment-field">
                    <label htmlFor="payment-email">Email address</label>
                    <input id="payment-email" name="payerEmail" type="email" autoComplete="email" value={email}
                      onChange={(event) => { setEmail(event.target.value); setFieldErrors((previous) => ({ ...previous, email: undefined })); }}
                      aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'payment-email-error' : undefined}
                      required maxLength={254} disabled={busy} placeholder="you@example.com" />
                    {fieldErrors.email && <p id="payment-email-error" role="alert">{fieldErrors.email}</p>}
                  </div>
                  <div className="payment-field">
                    <label htmlFor="payment-amount">Amount (INR)</label>
                    <div className="payment-amount-input">
                      <span aria-hidden="true">₹</span>
                      <input id="payment-amount" name="amount" inputMode="decimal" value={amount}
                        onChange={(event) => { setAmount(event.target.value); setFieldErrors((previous) => ({ ...previous, amount: undefined })); }}
                        aria-invalid={Boolean(fieldErrors.amount)} aria-describedby={fieldErrors.amount ? 'payment-amount-error' : undefined}
                        required disabled={busy} placeholder="0.00" />
                    </div>
                    {fieldErrors.amount && <p id="payment-amount-error" role="alert">{fieldErrors.amount}</p>}
                  </div>
                  <button disabled={busy} className="payment-action">
                    {busy ? 'Opening Razorpay…' : 'Continue to Razorpay'}
                  </button>
            </form>
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
          </section>
        )}
      </dialog>
    </>
  );
}
