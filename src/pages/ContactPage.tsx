import React, { useState } from 'react';
import { CheckCircle2, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitContactMessage } from '../lib/firestoreService';

export function ContactPage() {
  const { user, openAuthModal } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      openAuthModal('signin');
      return;
    }

    if (name.trim().length < 2 || subject.trim().length < 2 || message.trim().length < 5) {
      setError('Please enter your name, subject, and a message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage(user.uid, {
        name,
        email: email || user.email || '',
        subject,
        message,
      });
      setSent(true);
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#E63946] mb-2">Contact Us</p>
            <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
              Reach the Sahyadri BloodLink coordination team
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              For hospital blood bank partnerships, campus donation drives, or donor verification
              support, send us a message below.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#E63946] shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-[#111827]">Support & Partnerships</div>
                <div className="text-slate-600 text-xs mt-0.5">support@bloodbridge.org</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#E63946] shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-[#111827]">Coordinator Helpdesk</div>
                <div className="text-slate-600 text-xs font-mono mt-0.5">+91 20 4000 8800</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#E63946] shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-[#111827]">Operations Hub</div>
                <div className="text-slate-600 text-xs mt-0.5">
                  Baner Healthcare District, Pune, Maharashtra
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
              <h2 className="font-display text-xl font-bold text-[#111827]">Message Received</h2>
              <p className="mt-2 text-sm text-slate-600">
                Thank you for contacting Sahyadri BloodLink. Our team reviews inquiries in the operations
                console.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-6 px-5 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-semibold"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#111827]">Send a Message</h2>

              {!user && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#111827]">
                    Please sign in to submit an inquiry so we can track your response.
                  </span>
                  <button
                    type="button"
                    onClick={() => openAuthModal('signin')}
                    className="px-3 py-1.5 rounded-lg bg-[#E63946] text-white text-xs font-semibold shrink-0"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Hospital partnership, verification support, or blood drive"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                <textarea
                  required
                  rows={4}
                  maxLength={1200}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Inquiry
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
