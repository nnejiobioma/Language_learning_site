import Link from 'next/link';
import { GraduationCap, ArrowRight } from 'lucide-react';
import siteSettings from '../data/cms/site_settings.json';
import './tutoringCard.css';

// Eye-catching sidebar card offering 1-on-1 tutoring: a slowly turning colour border,
// with a glow and shine that pulse every few seconds. Content comes from the CMS
// (Site Settings → tutoringBanner); hidden when the CMS toggle is off.
export default function TutoringCard() {
  const tb = siteSettings.tutoringBanner || {};
  if (tb.enabled === false) return null;

  const title = [tb.titlePrefix || 'Need', tb.titleHighlight || 'Personal Tutoring'].join(' ');

  return (
    <div className="sidebar-widget tutoring-card">
      <span className="tutoring-card-shine" aria-hidden="true" />
      <span className="tutoring-card-tag">1-on-1 · Live</span>
      <div className="widget-header">
        <span className="tutoring-card-icon-wrap">
          <GraduationCap size={20} className="tutoring-card-icon" />
        </span>
        <h3>{title}?</h3>
      </div>
      <p className="tutoring-card-desc">
        {tb.description || 'Private lessons with native-speaking coaches, tailored to your goals.'}
      </p>
      <Link href="/contact?category=tutoring" className="tutoring-card-link" id="tutoring-card-cta">
        {tb.ctaText || 'Book 1-on-1 Tutoring'} <ArrowRight size={15} />
      </Link>
    </div>
  );
}
