export const formatAmount = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR',
}).format(amount / 100);

const formatDate = (date) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
}).format(date * 1000);

export async function loadPaymentLogo() {
  const logo = new Image();
  logo.src = '/logoimg.png';
  await logo.decode().catch(() => {});
  return logo.naturalWidth && logo.naturalHeight ? logo : null;
}

export function download(file, name) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function createScreenshot(receipt) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 880;
  const context = canvas.getContext('2d');

  const navy = '#0a2b52';
  const muted = '#52647a';
  function text(value, x, y, font, color = navy, maxWidth = 840) {
    context.font = font;
    context.fillStyle = color;
    context.fillText(value, x, y, maxWidth);
  }

  const wash = context.createLinearGradient(0, 0, 1080, 880);
  wash.addColorStop(0, '#eaf3ff');
  wash.addColorStop(1, '#e3f8f7');
  context.fillStyle = wash;
  context.fillRect(0, 0, 1080, 880);
  context.fillStyle = '#fff';
  context.beginPath();
  context.roundRect(52, 50, 976, 780, 32);
  context.fill();

  context.fillStyle = navy;
  context.beginPath();
  context.roundRect(52, 50, 976, 140, [32, 32, 0, 0]);
  context.fill();
  const logo = await loadPaymentLogo();
  if (logo) {
    const scale = 72 / Math.max(logo.naturalWidth, logo.naturalHeight);
    context.drawImage(logo, 112, 84, logo.naturalWidth * scale, logo.naturalHeight * scale);
  }
  text('TakeOff Holidayz', logo ? 207 : 112, 136, '700 39px Arial, sans-serif', '#fff');
  context.strokeStyle = '#85b7dc';
  context.setLineDash([7, 8]);
  context.beginPath();
  context.moveTo(702, 144);
  context.bezierCurveTo(788, 66, 842, 161, 923, 110);
  context.stroke();
  context.setLineDash([]);
  text('\u2708\ufe0e', 922, 121, '46px Arial, sans-serif', '#fff', 55);

  context.fillStyle = '#e4f4ea';
  context.beginPath();
  context.roundRect(796, 246, 164, 54, 27);
  context.fill();
  text('\u2713  PAID', 828, 282, '700 25px Arial, sans-serif', '#187539', 108);
  text('Payment received', 112, 302, '700 54px Georgia, serif', navy, 665);
  text(formatAmount(receipt.amount), 112, 407, '700 78px Arial, sans-serif', navy);
  context.fillStyle = '#d9e4f1';
  context.fillRect(112, 446, 848, 2);

  const rows = [
    ...(receipt.payerName ? [['Paid by', receipt.payerName]] : []),
    ['Payment ID', receipt.paymentId],
    ['Date and time', `${formatDate(receipt.date)} IST`],
  ];
  for (const [index, [label, value]] of rows.entries()) {
    const y = 516 + index * 64;
    text(label, 112, y, '26px Arial, sans-serif', muted, 226);
    text(value, 351, y, '700 28px Arial, sans-serif', navy, 609);
  }
  context.fillStyle = '#eff6fc';
  context.beginPath();
  context.roundRect(112, 705, 848, 70, 14);
  context.fill();
  text('Thank you for choosing TakeOff Holidayz.', 140, 748, '25px Arial, sans-serif', muted, 790);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Unable to create the screenshot.');
  return new File([blob], `TakeOff-${receipt.paymentId}.png`, { type: 'image/png' });
}
