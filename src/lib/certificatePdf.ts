import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { CertificateRecord } from '../types';
import { SACE_EMBLEM_SRC, SACE_WORDMARK_SRC } from '../components/BrandMark';

async function loadImageDataUrl(src: string): Promise<string | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateCertificateQrDataUrl(certificateId: string): Promise<string> {
  const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(certificateId)}`;
  return QRCode.toDataURL(verifyUrl, {
    width: 180,
    margin: 1,
    color: { dark: '#520380', light: '#FFFFFF' },
  });
}

export async function downloadCertificatePdf(cert: CertificateRecord): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  const [wordmarkUrl, emblemUrl, qrDataUrl] = await Promise.all([
    loadImageDataUrl(SACE_WORDMARK_SRC),
    loadImageDataUrl(SACE_EMBLEM_SRC),
    generateCertificateQrDataUrl(cert.certificateId).catch(() => null),
  ]);

  // Outer brand frame
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, w, h, 'F');
  doc.setDrawColor(82, 3, 128);
  doc.setLineWidth(1.8);
  doc.rect(10, 10, w - 20, h - 20);
  doc.setDrawColor(232, 163, 34);
  doc.setLineWidth(0.9);
  doc.rect(13.5, 13.5, w - 27, h - 27);

  // Brochure-inspired header band with white logo plate
  doc.setFillColor(255, 255, 255);
  doc.rect(14, 14, w - 28, 28, 'F');
  if (wordmarkUrl) {
    try {
      doc.addImage(wordmarkUrl, 'PNG', 22, 18, 72, 13);
    } catch {
      doc.setTextColor(82, 3, 128);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('SOUTH AUSTRALIAN COLLEGE OF ENGLISH', 22, 27);
    }
  } else {
    doc.setTextColor(82, 3, 128);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('SOUTH AUSTRALIAN COLLEGE OF ENGLISH', 22, 27);
  }

  doc.setTextColor(92, 83, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Woodards House, Level 1, 47 Waymouth Street, Adelaide SA 5000', w - 22, 23, { align: 'right' });
  doc.text('CRICOS: 00094M  ·  ABN: 32 008 156 161  ·  www.sace.edu.au', w - 22, 28.5, { align: 'right' });

  // Dual gold & purple rule (signature brochure motif)
  doc.setFillColor(232, 163, 34);
  doc.rect(14, 38, w - 28, 1.8, 'F');
  doc.setFillColor(82, 3, 128);
  doc.rect(14, 41, w - 28, 3.6, 'F');

  // Certificate type kicker
  const typeLabel =
    cert.type === 'assessment'
      ? 'ENGLISH PROFICIENCY ASSESSMENT CERTIFICATE'
      : cert.type === 'course'
      ? 'COURSE COMPLETION CERTIFICATE'
      : 'MOCK EXAMINATION SCORE CERTIFICATE';

  doc.setTextColor(82, 3, 128);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(typeLabel, w / 2, 56, { align: 'center' });

  doc.setTextColor(92, 83, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.text('This certifies that', w / 2, 67, { align: 'center' });

  // Student name
  doc.setTextColor(28, 21, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(29);
  doc.text(cert.studentName, w / 2, 82, { align: 'center' });

  // Divider under name
  doc.setDrawColor(232, 163, 34);
  doc.setLineWidth(0.7);
  doc.line(74, 87.5, w - 74, 87.5);

  // Title & details
  doc.setTextColor(92, 83, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('has successfully completed', w / 2, 98, { align: 'center' });

  doc.setTextColor(82, 3, 128);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text(cert.title, w / 2, 110, { align: 'center' });

  doc.setTextColor(28, 21, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(cert.detail, w / 2, 120, { align: 'center', maxWidth: 215 });

  // Score highlight box
  doc.setFillColor(246, 240, 250);
  doc.setDrawColor(82, 3, 128);
  doc.setLineWidth(0.3);
  doc.roundedRect(w / 2 - 68, 128, 136, 14, 2, 2, 'FD');
  doc.setTextColor(82, 3, 128);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(cert.scoreSummary, w / 2, 137, { align: 'center' });

  if (cert.isEstimate) {
    doc.setTextColor(145, 92, 0);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.text(
      'Note: Internally generated estimated result for study planning. Not an official IELTS, PTE, or external test score.',
      w / 2,
      149,
      { align: 'center' }
    );
  }

  // Footer row: Signatory | Official CRICOS Emblem Seal & ID | QR Code
  doc.setDrawColor(200, 195, 210);
  doc.setLineWidth(0.4);
  doc.line(24, 174, 96, 174);
  doc.setTextColor(28, 21, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(cert.signatory, 60, 180, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(92, 83, 102);
  doc.text('Authorised Signatory · SACE', 60, 185.5, { align: 'center' });

  if (emblemUrl) {
    try {
      doc.addImage(emblemUrl, 'PNG', w / 2 - 14, 152, 28, 26);
    } catch {
      // skip seal if unsupported
    }
  }
  doc.setTextColor(28, 21, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Certificate ID: ${cert.certificateId}`, w / 2, 182.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(92, 83, 102);
  doc.text(`Issued: ${cert.issueDate}`, w / 2, 187.5, { align: 'center' });

  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', w - 56, 154, 29, 29);
      doc.setFontSize(7.5);
      doc.setTextColor(92, 83, 102);
      doc.text('Scan to verify', w - 41.5, 187, { align: 'center' });
    } catch {
      doc.setFontSize(8);
      doc.text('Verify online', w - 41.5, 176, { align: 'center' });
    }
  }

  doc.save(`${cert.certificateId}.pdf`);
}
