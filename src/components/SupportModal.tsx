import { FormEvent, useState } from 'react';
import { CheckCircle2, MessageSquareWarning, X } from 'lucide-react';

interface SupportModalProps {
  onClose: () => void;
  onSubmitReport: (payload: {
    name: string;
    contact: string;
    subject: string;
    message: string;
  }) => void;
}

export function SupportModal({ onClose, onSubmitReport }: SupportModalProps) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('+228 ');
  const [subject, setSubject] = useState('Erreur de paiement Mobile Money');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    onSubmitReport({
      name: name.trim(),
      contact: contact.trim(),
      subject,
      message: message.trim(),
    });
    setSent(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="h-5 w-5 text-orange-500" />
            <h2 id="support-modal-title" className="font-display text-xl font-bold text-neutral-950">
              Signaler un problème
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sent ? (
          <div className="mt-5 space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-neutral-900">
              Votre signalement a été transmis à l’équipe PayEvent.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="sup-name" className="block text-xs font-semibold text-neutral-700">
                Votre nom
              </label>
              <input
                id="sup-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Koffi Mensah"
                className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sup-contact" className="block text-xs font-semibold text-neutral-700">
                Téléphone WhatsApp ou Email
              </label>
              <input
                id="sup-contact"
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+228 90 12 34 56"
                className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sup-subject" className="block text-xs font-semibold text-neutral-700">
                Type de problème
              </label>
              <select
                id="sup-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm"
              >
                <option value="Erreur de paiement Mobile Money">Erreur de paiement Mobile Money</option>
                <option value="Validation de compte">Validation de compte</option>
                <option value="Problème de billet QR">Problème de billet QR</option>
                <option value="Signaler une fraude">Signaler une fraude</option>
                <option value="Autre demande">Autre demande</option>
              </select>
            </div>

            <div>
              <label htmlFor="sup-msg" className="block text-xs font-semibold text-neutral-700">
                Description
              </label>
              <textarea
                id="sup-msg"
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Expliquez brièvement le problème rencontré..."
                className="mt-1 w-full rounded-xl border border-neutral-300 p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              className="min-h-[48px] w-full rounded-full bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Envoyer au support
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
