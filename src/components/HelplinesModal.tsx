import React from 'react';
import { X, AlertTriangle, PhoneCall } from 'lucide-react';
import { useSafeCircle } from '../context/SafeCircleContext';

interface HelplinesModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelplinesModal: React.FC<HelplinesModalProps> = ({ open, onClose }) => {
  const { helplines } = useSafeCircle();
  if (!open) return null;

  const activeHelplines = helplines.filter((h) => h.status === 'Active');

  return (
    <div
      className="fixed inset-0 z-50 bg-light-inverse-surface/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="helplinesModalTitle"
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-lg w-full p-6 flex flex-col gap-5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <h2 id="helplinesModalTitle" className="font-headline text-headline-sm text-light-primary">
            Verified crisis &amp; helpline directory
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close helpline directory"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-md bg-light-error-container text-light-on-error-container"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-title text-title-md">SafeCircle is not an emergency service</p>
            <p className="font-body text-body-md">
              Peer listeners are trained volunteers, not clinicians, and cannot dispatch emergency help. If you are in immediate danger, contact the verified services below.
            </p>
          </div>
        </div>

        <div className="divide-y divide-light-outline-variant border-y border-light-outline-variant">
          {activeHelplines.map((h) => (
            <div key={h.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-title text-title-md text-light-on-surface">{h.name}</p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {h.source} · Verified {h.lastReviewed}
                </p>
              </div>
              <a
                href={`tel:${h.number}`}
                className={`inline-flex items-center gap-1.5 font-mono text-mono-md tabular-nums shrink-0 hover:underline ${
                  h.isEmergency ? 'text-light-error' : 'text-light-primary'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{h.number}</span>
              </a>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
