import { DonorPublic } from '../types/bloodbridge';

export function getDonationEligibilityWindow(lastDonationDate: string): {
  daysSince: number;
  daysRemaining: number;
  isEligibleNow: boolean;
  nextEligibleDate: string;
  progressPercent: number;
} {
  const parsed = new Date(`${lastDonationDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      daysSince: 90,
      daysRemaining: 0,
      isEligibleNow: true,
      nextEligibleDate: 'Available now',
      progressPercent: 100,
    };
  }

  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - parsed.getTime());
  const daysSince = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, 90 - daysSince);
  const nextDate = new Date(parsed.getTime() + 90 * 24 * 60 * 60 * 1000);
  const nextEligibleDate = nextDate.toISOString().slice(0, 10);
  const progressPercent = Math.min(100, Math.round((daysSince / 90) * 100));

  return {
    daysSince,
    daysRemaining,
    isEligibleNow: daysRemaining === 0,
    nextEligibleDate,
    progressPercent,
  };
}

export function downloadDonorCertificate(donor: DonorPublic) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 980;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer navy border
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 14;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  // Inner crimson hairline border
  ctx.strokeStyle = '#E63946';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 58, canvas.width - 116, canvas.height - 116);

  // Header band
  ctx.fillStyle = '#111827';
  ctx.fillRect(58, 58, canvas.width - 116, 150);

  // Blood drop emblem
  ctx.fillStyle = '#E63946';
  ctx.beginPath();
  ctx.moveTo(145, 96);
  ctx.bezierCurveTo(145, 96, 110, 138, 110, 160);
  ctx.arc(145, 160, 35, Math.PI, 0, true);
  ctx.bezierCurveTo(180, 138, 145, 96, 145, 96);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic bold 40px "Playfair Display", serif';
  ctx.fillText('Sahyadri BloodLink', 205, 136);
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText('Connecting Lives, Saving Lives · Voluntary Donor Network', 205, 170);

  // Right status badge inside header
  ctx.fillStyle = '#E63946';
  ctx.fillRect(1080, 105, 210, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`GROUP ${donor.bloodGroup}`, 1185, 143);

  // Certificate Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E63946';
  ctx.font = 'bold 22px "DM Sans", sans-serif';
  ctx.fillText('CERTIFICATE OF APPRECIATION', canvas.width / 2, 295);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 52px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Voluntary Blood Donor Recognition', canvas.width / 2, 360);

  ctx.fillStyle = '#475569';
  ctx.font = '26px "DM Sans", sans-serif';
  ctx.fillText('This certificate proudly recognizes the life-saving commitment of', canvas.width / 2, 430);

  // Donor Name
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 62px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(donor.displayName, canvas.width / 2, 520);

  // Underline under name
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(320, 548);
  ctx.lineTo(1080, 548);
  ctx.stroke();

  // Details body
  ctx.fillStyle = '#334155';
  ctx.font = '24px "DM Sans", sans-serif';
  ctx.fillText(
    `Registered Voluntary Donor (${donor.city}, ${donor.state}) · Blood Group ${donor.bloodGroup}`,
    canvas.width / 2,
    605
  );
  ctx.fillText(
    `Last Recorded Donation: ${donor.lastDonationDate} · Verification: ${donor.verified ? 'Verified Member' : 'Registered Member'}`,
    canvas.width / 2,
    648
  );

  // Footer signatures
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 22px "DM Sans", sans-serif';
  ctx.fillText('Sahyadri BloodLink Healthcare Network', 120, 815);
  ctx.fillStyle = '#64748B';
  ctx.font = '18px "DM Sans", sans-serif';
  ctx.fillText('By Atharv Sonwane And PW Team', 120, 848);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.fillText(`Issued: ${new Date().toISOString().slice(0, 10)}`, canvas.width - 120, 815);
  ctx.fillStyle = '#64748B';
  ctx.font = '18px "DM Sans", sans-serif';
  ctx.fillText('Thank you for helping save lives.', canvas.width - 120, 848);

  const link = document.createElement('a');
  link.download = `Sahyadri-BloodLink-Certificate-${donor.displayName.replace(/[^a-z0-9]+/gi, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function downloadDonorIdCard(donor: DonorPublic) {
  const canvas = document.createElement('canvas');
  canvas.width = 1050;
  canvas.height = 660;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const eligibility = getDonationEligibilityWindow(donor.lastDonationDate);

  // Card background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Top navy header
  ctx.fillStyle = '#111827';
  ctx.fillRect(18, 18, canvas.width - 36, 150);

  // Blood drop icon
  ctx.fillStyle = '#E63946';
  ctx.beginPath();
  ctx.moveTo(94, 52);
  ctx.bezierCurveTo(94, 52, 62, 92, 62, 112);
  ctx.arc(94, 112, 32, Math.PI, 0, true);
  ctx.bezierCurveTo(126, 92, 94, 52, 94, 52);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic bold 34px "Playfair Display", serif';
  ctx.textAlign = 'left';
  ctx.fillText('Sahyadri BloodLink', 148, 88);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillText('VOLUNTARY BLOOD DONOR ID CARD', 148, 122);

  // Right header blood group badge
  ctx.fillStyle = '#E63946';
  ctx.fillRect(830, 48, 168, 90);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(donor.bloodGroup, 914, 108);

  // Donor details left column
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillText('DONOR NAME', 62, 228);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(donor.displayName.slice(0, 26), 62, 272);

  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillText('CITY & REGION', 62, 336);
  ctx.fillStyle = '#111827';
  ctx.font = '600 24px "DM Sans", sans-serif';
  ctx.fillText(`${donor.city}, ${donor.state}`, 62, 370);
  ctx.fillStyle = '#475569';
  ctx.font = '18px "DM Sans", sans-serif';
  ctx.fillText(donor.areaLabel, 62, 400);

  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillText('LAST DONATED & ELIGIBILITY', 62, 464);
  ctx.fillStyle = eligibility.isEligibleNow ? '#047857' : '#B91C1C';
  ctx.font = 'bold 22px "DM Sans", sans-serif';
  ctx.fillText(
    eligibility.isEligibleNow
      ? `Eligible Now · Last: ${donor.lastDonationDate}`
      : `Eligible in ${eligibility.daysRemaining}d (${eligibility.nextEligibleDate})`,
    62,
    498
  );

  // Verification Matrix Block (right side)
  const boxX = 760;
  const boxY = 230;
  const cell = 14;
  const grid = 13;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(boxX - 18, boxY - 18, grid * cell + 36, grid * cell + 36);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX - 18, boxY - 18, grid * cell + 36, grid * cell + 36);

  const seedStr = `${donor.id}|${donor.bloodGroup}|${donor.city}`;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = '#111827';
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
      const bit = ((hash >>> ((r * grid + c) % 31)) ^ (r * 7 + c * 13)) & 1;
      if (isCorner || bit === 1) {
        ctx.fillRect(boxX + c * cell, boxY + r * cell, cell - 2, cell - 2);
      }
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(donor.id.slice(0, 18), boxX + (grid * cell) / 2, boxY + grid * cell + 42);

  // Footer strip
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(18, 566, canvas.width - 36, 76);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Status: ${donor.verified ? 'Verified Donor' : 'Registered Member'} · By Atharv Sonwane And PW Team`,
    62,
    612
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E63946';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillText('108 / 104 EMERGENCY', 988, 612);

  const link = document.createElement('a');
  link.download = `Sahyadri-BloodLink-ID-${donor.displayName.replace(/[^a-z0-9]+/gi, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function downloadDonationReminderIcs(donor: DonorPublic, isMr = false) {
  const eligibility = getDonationEligibilityWindow(donor.lastDonationDate);
  const targetDateStr =
    eligibility.nextEligibleDate === 'Available now'
      ? new Date().toISOString().slice(0, 10)
      : eligibility.nextEligibleDate;

  const ymd = targetDateStr.replace(/-/g, '');
  const dtStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
  const uid = `bloodbridge-${donor.id}-${ymd}@bloodbridge.app`;

  const escapeIcs = (value: string) =>
    value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const summary = isMr
    ? `रक्तदान पात्रता दिवस (${donor.bloodGroup}) - Sahyadri BloodLink`
    : `Eligible to Donate Blood (${donor.bloodGroup}) - Sahyadri BloodLink`;

  const description = isMr
    ? `नमस्कार ${donor.displayName}, तुमच्या मागील रक्तदानास (${donor.lastDonationDate}) ९० दिवस पूर्ण होत आहेत. आज तुम्ही जवळच्या ब्लड बँक किंवा हॉस्पिटलमध्ये सुरक्षितपणे रक्तदान करू शकता.`
    : `Hi ${donor.displayName}, your 90-day safe interval since your last donation (${donor.lastDonationDate}) is complete. You can safely donate blood (${donor.bloodGroup}) today at a licensed blood bank in ${donor.city}.`;

  const location = `${donor.areaLabel}, ${donor.city}, ${donor.state}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sahyadri BloodLink//Donor Eligibility Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${ymd}T090000`,
    `DTEND:${ymd}T100000`,
    `SUMMARY:${escapeIcs(summary)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `LOCATION:${escapeIcs(location)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(summary)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Sahyadri-BloodLink-Donation-Reminder-${targetDateStr}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

