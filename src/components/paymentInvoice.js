import { download, formatAmount, loadPaymentLogo } from './paymentReceipt.js';

const width = 1055;
const height = 1492;
const navy = '#0a2b52';
const ink = '#17243a';
const pale = '#eaf0fa';
const green = '#187539';
const timeZone = 'Asia/Kolkata';
const tagline = 'A Complete Travel Partner';

function invoicePdf(jpeg) {
  const paint = 'q 595 0 0 842 0 0 cm /Invoice Do Q\n';
  const objects = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Invoice 4 0 R >> >> /Contents 5 0 R >>'],
    [`<< /Type /XObject /Subtype /Image /Width ${width * 2} /Height ${height * 2} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`, jpeg, '\nendstream'],
    [`<< /Length ${paint.length} >>\nstream\n${paint}endstream`],
  ];

  const parts = ['%PDF-1.4\n'];
  let offset = parts[0].length;
  const offsets = objects.map((object, index) => {
    const position = offset;
    const chunks = [`${index + 1} 0 obj\n`, ...object, '\nendobj\n'];
    parts.push(...chunks);
    offset += chunks.reduce((length, chunk) => length + (typeof chunk === 'string' ? chunk.length : chunk.size), 0);
    return position;
  });
  parts.push('xref\n0 6\n0000000000 65535 f \n');
  parts.push(...offsets.map((position) => `${String(position).padStart(10, '0')} 00000 n \n`));
  parts.push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

export async function downloadInvoice(receipt) {
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  function text(value, x, y, { size = 23, color = ink, weight = 400, align = 'left', maxWidth = width } = {}) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, maxWidth);
  }

  function box(x, y, w, h, color, radius = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function rule(x1, x2, y, color = navy) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  function footerWave(color, startY, endY) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, startY);
    ctx.bezierCurveTo(345, startY - 75, 430, endY + 38, width, endY);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }

  const amount = formatAmount(receipt.amount);
  const when = new Date(receipt.date * 1000);
  const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone }).format(when);
  const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZone }).format(when);
  const dateKey = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone }).format(when).replaceAll('-', '');
  const number = `THZ-${dateKey}-${receipt.paymentId.replace(/^pay_/, '')}`;

  box(0, 0, width, height, '#fff');
  for (const [color, start, end] of [['#1e5482', 528, 151], [navy, 570, 118]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(start, 0);
    ctx.bezierCurveTo(760, 66, 853, 235, width, end);
    ctx.lineTo(width, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#3975ad';
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(584, 190);
  ctx.bezierCurveTo(711, 9, 757, 185, 927, 75);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(945, 66);
  ctx.rotate(-.38);
  text('\u2708\ufe0e', 0, 27, { size: 88, color: '#fff', align: 'center' });
  ctx.restore();

  const logo = await loadPaymentLogo();
  if (logo) {
    const scale = Math.min(115 / logo.naturalWidth, 115 / logo.naturalHeight);
    ctx.drawImage(logo, 47, 48, logo.naturalWidth * scale, logo.naturalHeight * scale);
  }
  text('TakeOff Holidayz', 182, 108, { size: 43, color: navy, weight: 700 });
  text(tagline, 185, 143, { size: 17, color: navy, weight: 700 });
  rule(46, 1009, 207);

  text('INVOICE', 46, 322, { size: 86, color: navy, weight: 800 });
  text('Thank you for choosing TakeOff Holidayz.', 49, 367, { size: 24, maxWidth: 545 });
  text('Your payment has been received.', 49, 402, { size: 24 });
  box(48, 430, 110, 5, navy, 2);

  const details = [
    ['Invoice No.', number],
    ['Invoice Date', date],
    ['Payment Time', `${time} IST`],
    ['Payment ID', receipt.paymentId],
    ['Payment Status', 'Successful', green],
  ];
  details.forEach(([label, value, color], index) => {
    const y = 278 + index * 37;
    text(label, 622, y, { size: 20 });
    text(value, 787, y, { size: 21, weight: 700, color, maxWidth: 221 });
  });
  box(766, 259, 1.5, 171, '#a4b4c8');

  box(46, 478, 606, 163, pale, 16);
  text('Traveller Details', 70, 522, { size: 30, color: navy, weight: 700 });
  text('Name', 71, 566, { weight: 700 });
  text(receipt.payerName || 'Not provided', 207, 566, { weight: 700, maxWidth: 420 });
  text('Email', 71, 607, { weight: 700 });
  text(receipt.payerEmail || 'Not provided', 207, 607, { maxWidth: 420 });

  ctx.save();
  ctx.translate(854, 558);
  ctx.rotate(-.22);
  ctx.strokeStyle = green;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-146, -49, 292, 98, 14);
  ctx.roundRect(-136, -40, 272, 80, 8);
  ctx.stroke();
  text('\u2713  PAID', 0, 21, { size: 58, weight: 800, align: 'center', color: green });
  ctx.restore();

  box(46, 687, 963, 59, navy, [12, 12, 0, 0]);
  const headings = [['Description', 69, 'left'], ['Quantity', 582, 'center'], ['Unit Price', 802, 'right'], ['Amount', 986, 'right']];
  headings.forEach(([value, x, align]) => text(value, x, 725, { align, weight: 700, color: '#fff' }));
  text('Travel payment', 69, 796, { size: 25 });
  text('1', 582, 796, { align: 'center' });
  text(amount, 802, 796, { align: 'right' });
  text(amount, 986, 796, { align: 'right', weight: 700 });
  rule(46, 1009, 831, '#c2cfdf');

  box(609, 870, 400, 154, pale, 14);
  text('Subtotal', 635, 918);
  text(amount, 985, 918, { align: 'right' });
  rule(635, 985, 942, '#c2cfdf');
  box(609, 955, 400, 69, navy, [0, 0, 14, 14]);
  text('Total Paid', 635, 999, { weight: 700, color: '#fff' });
  text(amount, 985, 999, { align: 'right', size: 30, weight: 800, color: '#fff' });

  box(46, 1084, 4, 92, navy);
  text('Safe Travels!', 86, 1124, { color: navy, weight: 800, size: 39 });
  text('We look forward to being part of your next journey.', 86, 1163, { size: 24 });
  rule(46, 1009, 1227);
  text('+91 812 902 3279', 49, 1281, { size: 21, maxWidth: 245 });
  text('support.cok@takeoffholidayz.in', 318, 1281, { size: 21, maxWidth: 365 });
  text('www.takeoffholidayz.in', 1006, 1281, { size: 21, align: 'right', maxWidth: 280 });

  footerWave('#1d5180', 1342, 1392);
  footerWave(navy, 1371, 1413);
  text('TakeOff Holidayz', 49, 1445, { color: '#fff', weight: 700, size: 30 });
  text(tagline, 1007, 1445, { color: '#fff', size: 17, align: 'right' });

  const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', .94));
  if (!jpeg) throw new Error('Invoice rendering failed.');
  download(invoicePdf(jpeg), `${number}.pdf`);
}
