import React, { useState } from 'react';
import { Award, Download, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { SaceCricosEmblem } from '../components/BrandMark';
import { SaceBrochureCurveHeader } from '../components/BrochureMotifs';

export const CertificatesTab: React.FC = () => {
  const { certificates, navigate, showToast } = useApp();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  return (
    <div className="space-y-7">
      <SaceBrochureCurveHeader
        eyebrow="SACE Official Credentials · QR Verified"
        title="My Certificates"
        subtitle="Download high-resolution PDF certificates bearing official SACE crests, unique credential IDs, and scannable QR verification codes."
        rightSlot={
          <button
            type="button"
            onClick={() => navigate({ view: 'verify-cert' })}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#520380] shadow-md hover:bg-[#FFF8E6] transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4 text-[#E8A322]" />
            Public Verification Page
          </button>
        }
      />

      {certificates.length === 0 ? (
        <div className="rounded-xl border border-[#E4DCEB] bg-white p-12 text-center space-y-3">
          <Award className="h-9 w-9 text-[#520380]/60 mx-auto" />
          <p className="font-display text-base font-semibold text-[#1C1524]">No certificates issued yet</p>
          <p className="text-sm text-[#5C5366] max-w-md mx-auto">
            Complete the English Proficiency Assessment, finish a course above its completion
            threshold, or sit a mock examination to earn eligible certificates.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate({ view: 'assessment' })}
              className="rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white"
            >
              Take Assessment
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'dashboard', tab: 'exams' })}
              className="rounded-lg border border-[#E4DCEB] px-4 py-2 text-xs font-semibold text-[#1C1524]"
            >
              Attempt Mock Exam
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {certificates.map((cert) => (
            <div key={cert.certificateId} className="rounded-xl border border-[#E4DCEB] bg-white overflow-hidden flex flex-col">
              <div className="bg-[#520380] px-5 py-3 flex items-center justify-between text-white border-b-3 border-[#E8A322]">
                <span className="text-xs font-semibold text-[#FFB025]">
                  {cert.type === 'assessment'
                    ? 'Assessment Certificate'
                    : cert.type === 'course'
                    ? 'Course Completion'
                    : 'Mock Exam Certificate'}
                </span>
                <span className="font-mono text-[11px] text-white/80">{cert.certificateId}</span>
              </div>
              <div className="p-5 flex-1 flex items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <h2 className="font-display text-lg font-bold text-[#1C1524]">{cert.title}</h2>
                  <p className="text-xs text-[#5C5366]">{cert.detail}</p>
                  <p className="text-sm font-semibold text-[#520380] pt-1">{cert.scoreSummary}</p>
                  <p className="text-xs text-[#5C5366]">
                    Issued {cert.issueDate} · {cert.signatory}
                  </p>
                  {cert.isEstimate && (
                    <p className="text-[11px] text-[#B57400]">
                      Internally generated estimate — not an official external examination result.
                    </p>
                  )}
                </div>
                <SaceCricosEmblem className="h-14 w-auto object-contain shrink-0 opacity-95" />
              </div>
              <div className="px-5 py-3.5 border-t border-[#E7E3EC] bg-[#FAF9FC] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ view: 'verify-cert', certId: cert.certificateId })}
                  className="text-xs font-medium text-[#5C5366] hover:text-[#520380]"
                >
                  Verify Online
                </button>
                <button
                  type="button"
                  disabled={downloadingId === cert.certificateId}
                  onClick={async () => {
                    setDownloadingId(cert.certificateId);
                    try {
                      await downloadCertificatePdf(cert);
                      showToast('Certificate PDF downloaded.', 'success');
                    } finally {
                      setDownloadingId(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingId === cert.certificateId ? 'Generating...' : 'Download PDF'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
