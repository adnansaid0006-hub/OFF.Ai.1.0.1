import React, {useState} from 'react';
import {Download, FileText} from 'lucide-react';
import {exportCvToDocx, exportCvToPdf} from '../utils/docExport';
import type {CvData, CvTemplateId} from '../utils/types';

interface CvBuilderCardProps {
  initial?: Partial<CvData>;
}

const TEMPLATES: Array<{id: CvTemplateId; name: string; desc: string; swatch: string}> = [
  {id: 'modern-blue', name: 'Modern Blue', desc: 'Crisp corporate blue', swatch: '#1d4ed8'},
  {id: 'classic-formal', name: 'Classic Formal', desc: 'Times New Roman ATS', swatch: '#111827'},
  {id: 'minimal-clean', name: 'Minimal Clean', desc: 'Clean hairline balance', swatch: '#64748b'},
  {id: 'creative-header', name: 'Creative Header', desc: 'Dark executive banner', swatch: '#0f172a'},
];

export const CvBuilderCard: React.FC<CvBuilderCardProps> = ({initial}) => {
  const [cv, setCv] = useState<CvData>({
    template: initial?.template || 'modern-blue',
    fullName: initial?.fullName || '',
    title: initial?.title || '',
    email: initial?.email || '',
    phone: initial?.phone || '',
    location: initial?.location || '',
    summary: initial?.summary || '',
    experience: initial?.experience || '',
    education: initial?.education || '',
    skills: initial?.skills || '',
    languages: initial?.languages || 'English, Urdu',
  });
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);

  const setField = <K extends keyof CvData>(key: K, value: CvData[K]) => {
    setCv((prev) => ({...prev, [key]: value}));
  };

  const handlePdf = () => {
    setExporting('pdf');
    try {
      exportCvToPdf(cv);
    } finally {
      setTimeout(() => setExporting(null), 500);
    }
  };

  const handleDocx = async () => {
    setExporting('docx');
    try {
      await exportCvToDocx(cv);
    } finally {
      setTimeout(() => setExporting(null), 500);
    }
  };

  return (
    <div
      className="mt-3 rounded-2xl border p-4 sm:p-5 space-y-4 max-w-2xl"
      style={{
        backgroundColor: 'var(--th-surface)',
        borderColor: 'var(--th-border)',
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold" style={{color: 'var(--th-text)'}}>
            CV / Resume Builder
          </h3>
          <p className="text-xs" style={{color: 'var(--th-muted)'}}>
            Choose one of 4 static templates, edit your details, and download PDF or Word (.docx).
          </p>
        </div>
      </div>

      {/* 4 Static Template Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TEMPLATES.map((tpl) => {
          const active = cv.template === tpl.id;
          return (
            <button
              key={tpl.id}
              onClick={() => setField('template', tpl.id)}
              className="text-left p-2.5 rounded-xl border transition-all cursor-pointer"
              style={{
                borderColor: active ? 'var(--th-accent)' : 'var(--th-border)',
                backgroundColor: active ? 'var(--th-accent-soft)' : 'var(--th-input-bg)',
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{backgroundColor: tpl.swatch}} />
                <span className="text-xs font-semibold truncate" style={{color: 'var(--th-text)'}}>
                  {tpl.name}
                </span>
              </div>
              <p className="text-[11px] truncate" style={{color: 'var(--th-muted)'}}>
                {tpl.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
            Full Name
          </span>
          <input
            value={cv.fullName}
            onChange={(e) => setField('fullName', e.target.value)}
            placeholder="e.g. Ayesha Khan"
            className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
            style={{
              backgroundColor: 'var(--th-input-bg)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
            Role / Title
          </span>
          <input
            value={cv.title}
            onChange={(e) => setField('title', e.target.value)}
            placeholder="e.g. Software Developer"
            className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
            style={{
              backgroundColor: 'var(--th-input-bg)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
            Email
          </span>
          <input
            value={cv.email}
            onChange={(e) => setField('email', e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
            style={{
              backgroundColor: 'var(--th-input-bg)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
            Phone
          </span>
          <input
            value={cv.phone}
            onChange={(e) => setField('phone', e.target.value)}
            placeholder="+92 300 0000000"
            className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
            style={{
              backgroundColor: 'var(--th-input-bg)',
              borderColor: 'var(--th-border)',
              color: 'var(--th-text)',
            }}
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
          Location
        </span>
        <input
          value={cv.location}
          onChange={(e) => setField('location', e.target.value)}
          placeholder="City, Pakistan"
          className="w-full rounded-xl px-3 py-2 text-xs border outline-none"
          style={{
            backgroundColor: 'var(--th-input-bg)',
            borderColor: 'var(--th-border)',
            color: 'var(--th-text)',
          }}
        />
      </label>

      <div className="space-y-2.5">
        {(
          [
            ['summary', 'Professional Summary', '2–3 concise sentences about your strengths and goals...'],
            ['experience', 'Experience', 'Job Title — Company (Year–Year)\n• Key achievement'],
            ['education', 'Education', 'Degree — Institute (Year)'],
            ['skills', 'Skills', 'Communication, Microsoft Office, Cyber Security, JavaScript...'],
            ['languages', 'Languages', 'English, Urdu, Pashto'],
          ] as Array<[keyof CvData, string, string]>
        ).map(([key, label, placeholder]) => (
          <label key={key} className="block space-y-1">
            <span className="text-[11px] font-medium" style={{color: 'var(--th-muted)'}}>
              {label}
            </span>
            <textarea
              rows={key === 'languages' ? 1 : 2}
              value={cv[key] as string}
              onChange={(e) => setField(key, e.target.value)}
              placeholder={placeholder}
              className="w-full rounded-xl px-3 py-2 text-xs border outline-none resize-y"
              style={{
                backgroundColor: 'var(--th-input-bg)',
                borderColor: 'var(--th-border)',
                color: 'var(--th-text)',
              }}
            />
          </label>
        ))}
      </div>

      {/* Download Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          onClick={handlePdf}
          disabled={exporting !== null}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-opacity disabled:opacity-60 cursor-pointer"
          style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
        >
          <Download className="w-3.5 h-3.5" />
          {exporting === 'pdf' ? 'Exporting PDF...' : 'Download PDF'}
        </button>
        <button
          onClick={handleDocx}
          disabled={exporting !== null}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-60 cursor-pointer"
          style={{
            backgroundColor: 'var(--th-surface-strong)',
            borderColor: 'var(--th-border)',
            color: 'var(--th-text)',
          }}
        >
          <FileText className="w-3.5 h-3.5" />
          {exporting === 'docx' ? 'Exporting Word...' : 'Download Word (.docx)'}
        </button>
      </div>
    </div>
  );
};
