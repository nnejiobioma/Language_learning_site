import Link from 'next/link';
import { GraduationCap, ArrowRight } from 'lucide-react';
import siteSettings from '../data/cms/site_settings.json';
import './tutoringCard.css';

// Quiet sidebar card offering 1-on-1 tutoring. Content comes from the CMS
// (Site Settings → tutoringBanner); hidden when the CMS toggle is off.
export default function TutoringCard() {
  const tb = siteSettings.tutoringBanner || {};
  if (tb.enabled === false) return null;

  const title = [tb.titlePrefix || 'Need', tb.titleHighlight || 'Personal Tutoring'].join(' ');

  return (
    <div className="sidebar-widget tutoring-card">
      <div className="widget-header">
        <GraduationCap size={18} className="tutoring-card-icon" />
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
