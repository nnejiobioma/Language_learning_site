'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import SubscribeButton from '../../components/SubscribeButton';
import { LANGUAGES } from '../../data/languages';
import contactData from '../../data/cms/contact.json';
import { 
  Mail, 
  Send, 
  User, 
  MessageSquare, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Clock, 
  Globe2, 
  Tag, 
  Phone,
  ChevronDown
} from 'lucide-react';
import './contact.css';

const RECIPIENT_EMAILS = contactData.recipientEmails || [
  { email: 'nnejieb@gmail.com', label: 'Primary Contact' },
  { email: 'nneji.obioma@gmail.com', label: 'Founder & Academic Lead' }
];

const CATEGORIES = contactData.categories || [
  { id: 'tutoring', label: 'One-on-One Tutoring / Private Coaching' },
  { id: 'general', label: 'General Inquiry' },
  { id: 'feedback', label: 'Feedback & Feature Suggestions' },
  { id: 'language_request', label: 'Request a New Language / Dialect' },
  { id: 'content_correction', label: 'Report Translation or Audio Issue' },
  { id: 'technical_bug', label: 'Technical Support / Bug Report' },
  { id: 'partnership', label: 'School / Institutional Partnership' },
  { id: 'press', label: 'Press & Media' },
  { id: 'other', label: 'Other Topic' }
];

const FAQ_ITEMS = contactData.faqs || [
  {
    question: 'Who receives my contact request?',
    answer: 'Your message goes straight to the FliksLingo team. When you press Send, your email app opens with everything filled in, ready to send.'
  }
];

// Addresses live only inside the mailto link; they are never shown on the page.
const MAILTO_RECIPIENTS = RECIPIENT_EMAILS.map((r) => r.email).join(',');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'General Inquiry',
    language: 'All Languages / General',
    subject: '',
    message: ''
  });

  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'opened'
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const languagesList = Object.values(LANGUAGES);

  // Check URL query parameters for tutoring intent
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('category') === 'tutoring' || params.get('topic') === 'tutoring') {
        setFormData((prev) => ({
          ...prev,
          category: 'One-on-One Tutoring / Private Coaching',
          subject: prev.subject || 'Request for One-on-One Tutoring'
        }));
      }
    }
  }, []);

  // Field change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Blur handler for accessible :user-invalid synchronization
  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  // Trigger celebration confetti
  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {
      // Confetti is an aesthetic enhancement; fallback safely
    }
  };

  const isFormValid =
    formData.name.trim().length >= 2 &&
    EMAIL_PATTERN.test(formData.email.trim()) &&
    formData.subject.trim().length >= 3 &&
    formData.message.trim().length >= 10;

  // Pre-filled email for the visitor's own mail app
  const mailtoHref = `mailto:${MAILTO_RECIPIENTS}?subject=${encodeURIComponent(
    formData.subject || 'FliksLingo Inquiry'
  )}&body=${encodeURIComponent(
    [
      'Hello FliksLingo Team,',
      '',
      `Name: ${formData.name}`,
      `Email: ${formData.email}`,
      formData.phone ? `Phone: ${formData.phone}` : null,
      `Category: ${formData.category}`,
      `Language: ${formData.language}`,
      '',
      formData.message,
    ].filter((line) => line !== null).join('\n')
  )}`;

  // Submit: check the fields, then hand the message to the visitor's email app
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid) {
      setTouched({ name: true, email: true, subject: true, message: true });
      return;
    }
    window.location.href = mailtoHref;
    setStatus('opened');
    triggerConfetti();
  };

  // Reset form to send another message
  const handleReset = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      category: 'General Inquiry',
      language: 'All Languages / General',
      subject: '',
      message: ''
    });
    setTouched({});
    setStatus('idle');
  };

  return (
    <div className="contact-page-root">
      {/* Top Navbar */}
      <header className="contact-nav">
        <div className="contact-nav-container">
          <Link href="/" className="contact-brand" aria-label="FliksLingo Home">
            <img 
              src="/images/mascot.jpg" 
              alt="FliksLingo Mascot" 
              className="contact-brand-img" 
            />
            <span className="contact-brand-text">FliksLingo</span>
          </Link>

          <div className="contact-nav-right">
            <ThemeSwitcher />
            <Link href="/learn" className="contact-nav-btn secondary">
              Curriculum
            </Link>
            <Link href="/signup" className="contact-nav-btn primary">
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="contact-hero">
        <div className="contact-container">
          <div className="contact-hero-badge">
            <Mail size={16} />
            <span>{contactData.heroBadge || 'We are here to support your learning journey'}</span>
          </div>
          <h1 className="contact-hero-title">{contactData.heroTitle || 'Get in Touch with FliksLingo'}</h1>
          <p className="contact-hero-sub">
            {contactData.heroSubtitle || 'Have questions about our 12 world languages, feedback on quizzes, suggestions for new dialects, or want to partner with us? Reach our dedicated team directly below.'}
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="contact-container">
        <div className="contact-main-grid">
          {/* Left Column: Direct Contact Info & Support */}
          <aside className="contact-info-col">
            {/* What you can reach out for */}
            <div className="contact-info-card">
              <div className="info-card-header">
                <div className="info-icon-box gold">
                  <Sparkles size={22} />
                </div>
                <div>
                  <h3>How We Can Help</h3>
                  <span className="form-hint">Dedicated learner & community support</span>
                </div>
              </div>
              <ul className="topics-list">
                <li className="topic-item">
                  <span className="topic-icon">✦</span>
                  <span><strong>Language & Curriculum:</strong> Clarifications on grammar, idioms, or cultural proverbs.</span>
                </li>
                <li className="topic-item">
                  <span className="topic-icon">✦</span>
                  <span><strong>New Dialects:</strong> Request new regional dialects or language tracks to be added.</span>
                </li>
                <li className="topic-item">
                  <span className="topic-icon">✦</span>
                  <span><strong>Translation Feedback:</strong> Help us refine native audio phonetics or vocabulary nuances.</span>
                </li>
                <li className="topic-item">
                  <span className="topic-icon">✦</span>
                  <span><strong>Schools & Organizations:</strong> Bring FliksLingo gamified learning to your classroom.</span>
                </li>
              </ul>
            </div>

            {/* Quick Response Time */}
            <div className="response-time-chip">
              <Clock size={18} />
              <span>Fast Response: We typically reply within 12 - 24 hours.</span>
            </div>
          </aside>

          {/* Right Column: Contact Form */}
          <section className="contact-form-wrapper" aria-labelledby="form-heading">
            {status === 'opened' ? (
              <div className="form-success-card">
                <div className="success-icon-large">
                  <CheckCircle2 size={36} />
                </div>
                <h2 className="success-title">Your email app should now be open</h2>
                <p className="success-message">
                  Thanks, <strong>{formData.name}</strong>. Your message is ready in a new email — just press
                  Send there. We&apos;ll reply to <strong>{formData.email}</strong>.
                </p>

                <a href={mailtoHref} className="success-recipients-box" id="contact-reopen-mail-link">
                  <Mail size={16} />
                  <span>Nothing opened? Open the email again</span>
                </a>

                <button 
                  type="button" 
                  className="send-another-btn" 
                  onClick={handleReset}
                  id="send-another-message-btn"
                >
                  Write another message
                </button>
              </div>
            ) : (
              <>
                <div className="form-header">
                  <h2 id="form-heading" className="form-title">Send a Request</h2>
                  <p className="form-subtitle">
                    Fill in the form and press Send. Your email app will open with your message ready to go.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="contact-form" noValidate>
                  {/* Row 1: Name and Email */}
                  <div className="form-row-2col">
                    <div className="form-group">
                      <label htmlFor="contact-name" className="form-label">
                        Your Full Name <span className="required-star">*</span>
                      </label>
                      <div className="input-with-icon">
                        <User size={18} className="input-icon" />
                        <input
                          type="text"
                          id="contact-name"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g. Maria Gonzalez"
                          required
                          minLength={2}
                          autoComplete="name"
                          className="form-input"
                          aria-required="true"
                        />
                      </div>
                      {touched.name && formData.name.trim().length < 2 && (
                        <div className="field-error-msg visible">
                          <AlertCircle size={13} /> Please provide your name (at least 2 characters).
                        </div>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="contact-email" className="form-label">
                        Your Email Address <span className="required-star">*</span>
                      </label>
                      <div className="input-with-icon">
                        <Mail size={18} className="input-icon" />
                        <input
                          type="email"
                          id="contact-email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="you@example.com"
                          required
                          autoComplete="email"
                          className="form-input"
                          aria-required="true"
                        />
                      </div>
                      {touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()) && (
                        <div className="field-error-msg visible">
                          <AlertCircle size={13} /> Please enter a valid email address.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Category and Language */}
                  <div className="form-row-2col">
                    <div className="form-group">
                      <label htmlFor="contact-category" className="form-label">
                        Inquiry Category
                      </label>
                      <div className="input-with-icon">
                        <Tag size={18} className="input-icon" />
                        <select
                          id="contact-category"
                          name="category"
                          value={formData.category}
                          onChange={handleChange}
                          className="form-select"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat.id} value={cat.label}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="contact-language" className="form-label">
                        Language of Interest
                      </label>
                      <div className="input-with-icon">
                        <Globe2 size={18} className="input-icon" />
                        <select
                          id="contact-language"
                          name="language"
                          value={formData.language}
                          onChange={handleChange}
                          className="form-select"
                        >
                          <option value="All Languages / General">🌍 All Languages / General</option>
                          {languagesList.map((lang) => (
                            <option key={lang.id} value={`${lang.name} (${lang.flag})`}>
                              {lang.flag} {lang.name} — {lang.nativeName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Subject and Optional Phone */}
                  <div className="form-row-2col">
                    <div className="form-group">
                      <label htmlFor="contact-subject" className="form-label">
                        Subject Line <span className="required-star">*</span>
                      </label>
                      <div className="input-with-icon">
                        <MessageSquare size={18} className="input-icon" />
                        <input
                          type="text"
                          id="contact-subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g. Question about Yoruba tonal marks"
                          required
                          minLength={3}
                          className="form-input"
                          aria-required="true"
                        />
                      </div>
                      {touched.subject && formData.subject.trim().length < 3 && (
                        <div className="field-error-msg visible">
                          <AlertCircle size={13} /> Please provide a subject line (at least 3 characters).
                        </div>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="contact-phone" className="form-label">
                        Phone Number <span className="form-hint">(Optional)</span>
                      </label>
                      <div className="input-with-icon">
                        <Phone size={18} className="input-icon" />
                        <input
                          type="tel"
                          id="contact-phone"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="+1 (555) 000-0000"
                          autoComplete="tel"
                          className="form-input"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Message Field */}
                  <div className="form-group">
                    <label htmlFor="contact-message" className="form-label">
                      Your Message <span className="required-star">*</span>
                    </label>
                    <div className="input-with-icon textarea-icon-wrap">
                      <MessageSquare size={18} className="input-icon" />
                      <textarea
                        id="contact-message"
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Tell us about your question, feedback, or request in detail..."
                        required
                        minLength={10}
                        rows={5}
                        className="form-textarea"
                        aria-required="true"
                      />
                    </div>
                    <div className="form-field-footer">
                      {touched.message && formData.message.trim().length < 10 ? (
                        <div className="field-error-msg visible">
                          <AlertCircle size={13} /> Please enter at least 10 characters.
                        </div>
                      ) : <span />}
                      <span className="char-counter">{formData.message.length} characters</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="submit-btn"
                      id="contact-submit-button"
                    >
                      <Send size={18} />
                      <span>Send</span>
                    </button>
                    <p className="form-hint form-send-hint">Opens your email app with the message filled in.</p>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>

        {/* FAQ Section */}
        <section className="contact-faq-section" aria-labelledby="faq-heading">
          <div className="faq-header">
            <h2 id="faq-heading" className="faq-title">Frequently Asked Questions</h2>
            <p className="faq-sub">Quick answers about reaching out, language suggestions, and responses.</p>
          </div>

          <div className="faq-grid">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="faq-item">
                  <button
                    type="button"
                    className="faq-question-btn"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    id={`faq-btn-${idx}`}
                  >
                    <span>{item.question}</span>
                    <ChevronDown size={18} className={`faq-chevron ${isOpen ? 'open' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="faq-answer">
                      <p>{item.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="contact-footer">
        <div className="contact-container contact-footer-inner">
          <p>© {new Date().getFullYear()} FliksLingo. Master 12 World Languages. All rights reserved.</p>
          <div className="contact-footer-links">
            <SubscribeButton
              source="contact_footer"
              label="Subscribe to Newsletter"
              icon="bell"
              buttonId="contact-footer-subscribe-btn"
            />
            <Link href="/" id="contact-footer-home-link">Home</Link>
            <Link href="/learn" id="contact-footer-curriculum-link">Curriculum</Link>
            <Link href="/about" id="contact-footer-about-link">About Us</Link>
            <Link href="/contact" id="contact-footer-contact-link">Contact Us</Link>
            <Link href="/terms" id="contact-footer-terms-link">Terms of Use</Link>
            <Link href="/privacy" id="contact-footer-privacy-link">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
