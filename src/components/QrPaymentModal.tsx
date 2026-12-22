import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Upload,
  CheckCircle2,
  Copy,
  Loader2,
  ShieldCheck,
  AlertCircle,
  QrCode,
} from 'lucide-react';
import type { Course, Enrollment, PaymentSettings } from '../types';
import {
  fetchPaymentSettings,
  DEFAULT_PAYMENT_SETTINGS,
  createEnrollment,
  submitPaymentProofForEnrollment,
  logUserActivity,
} from '../lib/store';
import { compressImageToDataUrl } from '../lib/imageUtils';
import { useApp } from '../context/AppContext';

export const QrPaymentModal: React.FC<{
  course: Course;
  existingEnrollment?: Enrollment;
  onClose: () => void;
  onSubmitted: () => Promise<void>;
}> = ({ course, existingEnrollment, onClose, onSubmitted }) => {
  const { firebaseUser, profile, showToast, triggerAchievement } = useApp();
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [proofDataUrl, setProofDataUrl] = useState<string>(existingEnrollment?.paymentProofUrl || '');
  const [txRef, setTxRef] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const uniqueRef =
    existingEnrollment?.paymentRef ||
    `SACE-${(firebaseUser?.uid || 'USR').slice(0, 4).toUpperCase()}-${course.courseId
      .slice(-4)
      .toUpperCase()}`;

  useEffect(() => {
    setTxRef(uniqueRef);
  }, [uniqueRef]);

  useEffect(() => {
    fetchPaymentSettings()
      .then((s) => setSettings(s))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (settings.customQrDataUrl) {
      setQrDataUrl(settings.customQrDataUrl);
      return;
    }
    const payload = [
      settings.upiId ? `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(settings.accountName)}&am=${course.priceAud}&cu=AUD&tn=${encodeURIComponent(uniqueRef)}` : '',
      !settings.upiId ? `SACE PAYMENT\nAccount: ${settings.accountName}\nPayID: ${settings.payId}\nAmount: AUD ${course.priceAud}\nRef: ${uniqueRef}` : '',
    ].filter(Boolean)[0];

    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#520380', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [settings, course.priceAud, uniqueRef]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => showToast(`${label} copied.`, 'info')).catch(() => {});
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 1000,
        maxHeight: 1200,
        quality: 0.78,
        maxBytes: 420000,
      });
      setProofDataUrl(compressed);
      showToast('Payment screenshot attached.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!proofDataUrl) {
      setError('Please upload a clear screenshot or receipt image of your payment before submitting.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const userName = profile?.fullName || firebaseUser.displayName || 'SACE Student';
      const userEmail = profile?.email || firebaseUser.email || '';

      if (existingEnrollment) {
        await submitPaymentProofForEnrollment({
          enrollmentId: existingEnrollment.enrollmentId,
          paymentRef: txRef.trim() || uniqueRef,
          paymentProofUrl: proofDataUrl,
          paymentProofNote: note.trim(),
          userName,
          userEmail,
        });
      } else {
        await createEnrollment({
          userId: firebaseUser.uid,
          userName,
          userEmail,
          course,
          paymentStatus: 'pending_payment',
          paymentMethod: 'qr_proof',
          paymentRef: txRef.trim() || uniqueRef,
          paymentProofUrl: proofDataUrl,
          paymentProofNote: note.trim(),
        });
      }

      await logUserActivity({
        userId: firebaseUser.uid,
        userName,
        userEmail,
        action: 'Submitted Payment Proof',
        category: 'payment',
        details: `Uploaded QR payment proof for "${course.title}" (AUD $${course.priceAud}, Ref: ${txRef.trim() || uniqueRef}).`,
        targetId: course.courseId,
      });

      await onSubmitted();
      triggerAchievement({
        title: 'Payment Proof Submitted!',
        subtitle: `Our Superadmin team will verify your receipt for "${course.title}" and unlock full access shortly.`,
        badgeLabel: 'Enrolment Pending Review',
        tone: 'gold',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit payment proof. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1524]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-[#E7E3EC] shadow-2xl overflow-hidden my-8">
        <div className="bg-[#520380] px-6 py-4 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <QrCode className="h-5 w-5 text-[#FFB025] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold truncate">
                Scan QR &amp; Upload Payment Proof
              </h2>
              <p className="text-xs text-white/80 truncate">{course.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="h-[3px] w-full bg-[#FFB025]" />

        <form onSubmit={handleSubmitProof} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {existingEnrollment?.paymentStatus === 'rejected' && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong>Previous proof rejected:</strong>{' '}
                {existingEnrollment.rejectionReason || 'Please upload a clearer receipt image.'}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* QR Code Block */}
            <div className="md:col-span-5 rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-4 flex flex-col items-center text-center">
              <span className="text-xs font-semibold text-[#520380]">Step 1 · Scan to Pay</span>
              <div className="mt-3 rounded-xl border border-[#E7E3EC] bg-white p-2.5 shadow-xs">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="SACE payment QR code"
                    className="h-44 w-44 object-contain"
                  />
                ) : (
                  <div className="h-44 w-44 flex items-center justify-center text-xs text-[#5C5366]">
                    Generating QR...
                  </div>
                )}
              </div>
              <div className="mt-3 font-display text-2xl font-bold text-[#520380] tabular-nums">
                AUD ${course.priceAud}
              </div>
              <p className="mt-1 text-[11px] text-[#5C5366]">
                Course access unlocks once Admin/Superadmin verifies your uploaded proof.
              </p>
            </div>

            {/* Transfer Details */}
            <div className="md:col-span-7 space-y-3 text-xs">
              <p className="text-[#5C5366] leading-relaxed">{settings.instructions}</p>
              <div className="rounded-xl border border-[#E7E3EC] divide-y divide-[#E7E3EC] bg-white">
                <div className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[#5C5366]">Account Name</div>
                    <div className="font-semibold text-[#1C1524]">{settings.accountName}</div>
                  </div>
                </div>
                {settings.payId && (
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[#5C5366]">PayID</div>
                      <div className="font-mono font-semibold text-[#1C1524]">{settings.payId}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(settings.payId, 'PayID')}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E7E3EC] px-2.5 py-1 text-[11px] font-medium text-[#520380] hover:bg-[#F6F0FA]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                )}
                {(settings.bsb || settings.accountNumber) && (
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[#5C5366]">BSB / Account</div>
                      <div className="font-mono font-semibold text-[#1C1524]">
                        {settings.bsb} · {settings.accountNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${settings.bsb} ${settings.accountNumber}`, 'Bank details')}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E7E3EC] px-2.5 py-1 text-[11px] font-medium text-[#520380] hover:bg-[#F6F0FA]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                )}
                <div className="p-3 flex items-center justify-between gap-2 bg-[#FFF8E6]/60">
                  <div>
                    <div className="text-[#5C5366]">Required Payment Reference</div>
                    <div className="font-mono font-bold text-[#520380]">{uniqueRef}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(uniqueRef, 'Reference')}
                    className="inline-flex items-center gap-1 rounded-md bg-[#FFB025] px-2.5 py-1 text-[11px] font-semibold text-[#1C1524]"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Upload Proof */}
          <div className="space-y-4 pt-4 border-t border-[#E7E3EC]">
            <div className="text-xs font-semibold text-[#520380]">
              Step 2 · Upload Payment Proof Screenshot / Receipt
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {proofDataUrl ? (
              <div className="rounded-xl border border-[#520380]/30 bg-[#F6F0FA] p-4 flex flex-col sm:flex-row items-center gap-4">
                <img
                  src={proofDataUrl}
                  alt="Uploaded payment proof preview"
                  className="h-28 w-28 rounded-lg border border-[#E7E3EC] object-cover bg-white shrink-0"
                />
                <div className="flex-1 text-xs space-y-1 text-center sm:text-left">
                  <div className="font-semibold text-[#520380] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Proof image ready for submission
                  </div>
                  <p className="text-[#5C5366]">
                    Make sure the amount, date, and reference ID are clearly visible.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="mt-2 rounded-md border border-[#E7E3EC] bg-white px-3 py-1.5 font-semibold text-[#520380] hover:bg-[#FAF9FC]"
                  >
                    Replace Screenshot
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="w-full rounded-xl border-2 border-dashed border-[#520380]/35 bg-[#FAF9FC] hover:bg-[#F6F0FA] p-6 flex flex-col items-center justify-center gap-2 transition-colors"
              >
                {uploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-[#520380]" />
                ) : (
                  <Upload className="h-6 w-6 text-[#520380]" />
                )}
                <span className="text-sm font-semibold text-[#1C1524]">
                  {uploading ? 'Processing image...' : 'Click to upload payment screenshot (JPG, PNG, WebP)'}
                </span>
                <span className="text-xs text-[#5C5366]">
                  Images are automatically compressed for secure verification.
                </span>
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">
                  Transaction Reference / UTR Number
                </label>
                <input
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="Enter bank/UPI ref ID"
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm font-mono focus:border-[#520380] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">
                  Note for Admin (optional)
                </label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Paid via CBA app at 2:15 PM"
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm focus:border-[#520380] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E7E3EC]">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#5C5366]">
              <ShieldCheck className="h-4 w-4 text-[#520380]" />
              Verified manually by SACE Admin / Superadmin
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#5C5366]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !proofDataUrl}
                className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Proof for Approval
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
