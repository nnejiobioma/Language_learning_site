'use client';

import Link from 'next/link';
import { GraduationCap, ArrowRight } from 'lucide-react';
import siteSettingsJson from '../data/cms/site_settings.json';
import { PageEditProvider, PageEditButton, useCanEditPage } from './PageEditor';
import { useSavedPageData } from '../lib/lessonEditing';
import './tutoringCard.css';

const SETTINGS_PATH = 'src/data/cms/site_settings.json';

// Eye-catching sidebar card offering 1-on-1 tutoring: a slowly turning colour border,
// with a glow and shine that pulse every few seconds. Content comes from
// site_settings.json (tutoringBanner); editors can change it with the Edit button.
export default function TutoringCard() {
  const settings = useSavedPageData(SETTINGS_PATH, siteSettingsJson);
  return (
    <PageEditProvider page="learn" data={settings}>
      <TutoringCardBody tb={settings.tutoringBanner || {}} />
    </PageEditProvider>
  );
}

function TutoringCardBody({ tb }) {
  const canEdit = useCanEditPage();

  if (tb.enabled === false) {
    // Hidden from learners; editors get a note so they can switch it back on.
    if (!canEdit) return null;
    return (
      <div className="sidebar-widget tutoring-card-hidden">
        <p>The tutoring card is switched off, so learners don’t see it.</p>
        <PageEditButton section="tutoringBanner" />
      </div>
    );
  }

  const title = [tb.titlePrefix || 'Need', tb.titleHighlight || 'Personal Tutoring'].join(' ');

  return (
    <div className="sidebar-widget tutoring-card">
      <span className="tutoring-card-shine" aria-hidden="true" />
      <span className="tutoring-card-tag">{tb.tag || '1-on-1 · Live'}</span>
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
      <PageEditButton section="tutoringBanner" />
    </div>
  );
}
