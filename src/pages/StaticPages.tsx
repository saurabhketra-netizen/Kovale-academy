import { Check } from 'lucide-react';
import { useState } from 'react';
import { submitContactInquiry } from '../lib/firestoreApi.ts';
import type { AppRoute } from '../lib/types.ts';

export function PricingPage({ onNavigate }: { onNavigate: (next: AppRoute) => void }) {
  const plans = [
    {
      name: 'Single Course',
      audience: 'For focused skill upgrades',
      price: '₹2,499 – ₹4,999',
      cadence: 'One-time payment',
      features: [
        'Lifetime access to all HD lessons',
        'Downloadable checklists and notes',
        'Progress tracking and lesson resume',
        'Server-verified payment receipt',
      ],
      cta: 'Browse courses',
      action: () => onNavigate({ page: 'courses' }),
    },
    {
      name: 'Engineering Track',
      audience: 'For full-stack builders',
      price: 'Save up to 30%',
      cadence: 'With coupon code LAUNCH30',
      features: [
        'Access curated architecture & security courses',
        'Full access to downloadable templates',
        'Verified student reviews & discussion',
        'Priority curriculum updates',
      ],
      cta: 'Explore courses',
      action: () => onNavigate({ page: 'courses' }),
    },
    {
      name: 'Team Cohort',
      audience: 'For engineering organizations (5+ seats)',
      price: 'Custom invoice',
      cadence: 'Annual seat licensing',
      features: [
        'GST-compliant company invoicing',
        'Dedicated onboarding for engineering leads',
        'Cohort progress summaries for managers',
        'Direct Q&A office hours',
      ],
      cta: 'Contact sales',
      action: () => onNavigate({ page: 'contact' }),
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-14 space-y-12">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-display text-4xl font-semibold text-[#0F172A]">Transparent pricing</h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Pay once per course with lifetime access, or license a full track for your engineering organization. All payments are verified server-side via Razorpay.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between gap-8"
          >
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">{plan.name}</h2>
                <p className="text-xs text-slate-500 mt-1">{plan.audience}</p>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {plan.price}
                </div>
                <div className="text-xs text-slate-500 mt-1">{plan.cadence}</div>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700 pt-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={plan.action}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] transition-colors"
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage({ onNavigate }: { onNavigate: (next: AppRoute) => void }) {
  return (
    <div className="max-w-[820px] mx-auto px-6 py-14 space-y-10">
      <div className="space-y-3">
        <h1 className="font-display text-4xl font-semibold text-[#0F172A]">About Kovale Academy</h1>
        <p className="text-base text-slate-600 leading-relaxed">
          We build concise, rigorous courses for engineers, analysts, and product designers who prefer real production systems over toy tutorials.
        </p>
      </div>

      <div className="border-t border-slate-200 pt-8 space-y-6 text-sm text-slate-700 leading-relaxed">
        <p>
          Every course is authored by a practicing staff or principal engineer who has designed and operated the systems they teach — from high-volume payment APIs and normalized PostgreSQL schemas to WCAG-compliant design systems and zero-trust security boundaries.
        </p>
        <p>
          Our platform reflects the standards we teach: role-based access enforcement at the database boundary, cryptographic signature verification on every payment, disciplined typography, and fast, accessible interfaces.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-200 pt-8">
        <div>
          <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">100%</div>
          <div className="text-xs text-slate-600 mt-1">Practitioner-authored curriculum</div>
        </div>
        <div>
          <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">Lifetime</div>
          <div className="text-xs text-slate-600 mt-1">Access and future revisions</div>
        </div>
        <div>
          <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">18+</div>
          <div className="text-xs text-slate-600 mt-1">Countries represented</div>
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'courses' })}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF]"
        >
          Explore the catalog
        </button>
      </div>
    </div>
  );
}

export function ContactPage({ supportEmail = 'support@kovaleacademy.edu' }: { supportEmail?: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await submitContactInquiry({ name, email, subject, message });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setStatus({ type: 'ok', text: 'Your message has been received. Our team will respond within one business day.' });
    } catch {
      setStatus({ type: 'err', text: 'Could not submit your message. Check all fields and try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-12">
      <div className="md:col-span-5 space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#0F172A]">Contact us</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Questions about course prerequisites, team licensing, billing receipts, or technical issues? Send a message and our support desk will reply directly.
        </p>
        <div className="pt-4 border-t border-slate-200 space-y-2 text-sm text-slate-700">
          <div>
            <div className="text-xs text-slate-500">Email</div>
            <div className="font-medium">{supportEmail}</div>
          </div>
          <div className="pt-2">
            <div className="text-xs text-slate-500">Hours</div>
            <div className="font-medium">Monday – Friday, 9:00 AM – 6:00 PM IST</div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-7 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="contact-name" className="text-xs font-medium text-slate-700">Full name</label>
            <input
              id="contact-name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="contact-email" className="text-xs font-medium text-slate-700">Email</label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-subject" className="text-xs font-medium text-slate-700">Subject</label>
          <input
            id="contact-subject"
            required
            minLength={2}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-message" className="text-xs font-medium text-slate-700">Message</label>
          <textarea
            id="contact-message"
            required
            minLength={10}
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        {status && (
          <div
            className={`text-xs rounded-lg p-3 border ${
              status.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-[#059669]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {status.text}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Send message'}
        </button>
      </form>
    </div>
  );
}
