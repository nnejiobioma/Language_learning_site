'use client';

import React from 'react';
import Link from 'next/link';
import PublicHeader from '../../components/PublicHeader';
import SiteFooter from '../../components/SiteFooter';
import { LANGUAGES } from '../../data/languages';
import aboutJson from '../../data/cms/about.json';
import { PageEditProvider, PageEditButton } from '../../components/PageEditor';
import { useSavedPageData } from '../../lib/lessonEditing';
import { Globe2, Sparkles, Award, Heart, BookOpen, GraduationCap, Compass, Mail } from 'lucide-react';
import './about.css';

const PILLAR_ICONS = { Sparkles, Globe2, Compass, GraduationCap, Heart, Award, BookOpen };

const DEFAULT_METRICS = [
  { value: '12', label: 'World Languages' },
  { value: '2,400+', label: 'Vocabulary & Questions' },
  { value: '5', label: 'Quiz Styles & Audio' },
  { value: '100%', label: 'Free to Learn' },
];

export default function AboutUsPage() {
  const aboutData = useSavedPageData('src/data/cms/about.json', aboutJson);
  const languages = Object.values(LANGUAGES);
  const story = aboutData.story || {};
  const cta = aboutData.cta || {};

  return (
    <PageEditProvider page="about" data={aboutData}>
    <div className="pp-root">
      <PublicHeader />

      <main className="pp-main">
        <div className="pp-container">
          {/* Intro */}
          <section className="pp-intro">
            <PageEditButton section="intro" />
            <span className="pp-eyebrow">{aboutData.heroBadge || 'Our Mission & Story'}</span>
            <h1 className="pp-title">
              {aboutData.heroTitle || 'Bridging Cultures,'}{' '}
              <span className="pp-title-accent">{aboutData.heroHighlight || 'One Language at a Time.'}</span>
            </h1>
            <p className="pp-lead">
              {aboutData.heroSubtitle ||
                'FliksLingo is a modern, gamified language learning platform built to celebrate linguistic diversity.'}
            </p>
          </section>

          <div className="pp-edit-anchor">
          <PageEditButton section="metrics" />
          <dl className="about-stats">
            {(aboutData.metrics || DEFAULT_METRICS).map((m) => (
              <div key={m.label} className="about-stat">
                <dt>{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
          </div>
        </div>

        {/* Story */}
        <section className="pp-section">
          <PageEditButton section="story" />
          <div className="pp-container about-story">
            <div>
              <h2 className="pp-section-title">{story.heading || 'Why We Built FliksLingo'}</h2>
              <p className="about-story-lead">
                {story.lead || 'We believe that learning a new language is the most powerful way to build empathy, expand horizons, and discover new cultures.'}
              </p>
              {story.paragraph1 && <p className="about-story-p">{story.paragraph1}</p>}
              {story.paragraph2 && <p className="about-story-p">{story.paragraph2}</p>}
            </div>

            <figure className="about-quote">
              <img src={story.image || '/images/mascot.jpg'} alt="" className="about-quote-img" />
              <blockquote>&ldquo;{story.quoteText || 'A different language is a different vision of life.'}&rdquo;</blockquote>
              <figcaption>— {story.quoteAuthor || 'Federico Fellini'}</figcaption>
            </figure>
          </div>
        </section>

        {/* What makes it different */}
        <section className="pp-section">
          <PageEditButton section="pillars" />
          <div className="pp-container">
            <div className="pp-section-head">
              <h2 className="pp-section-title">{aboutData.pillarsHeading || 'The FliksLingo Difference'}</h2>
              <p className="pp-section-sub">
                {aboutData.pillarsSubheading || 'Built from the ground up for modern polyglots, students, and culture enthusiasts.'}
              </p>
            </div>
            <div className="about-pillars">
              {(aboutData.pillars || []).map((p) => {
                const Icon = PILLAR_ICONS[p.icon] || Sparkles;
                return (
                  <article key={p.title} className="about-pillar">
                    <span className="about-pillar-icon" aria-hidden="true"><Icon size={20} /></span>
                    <h3>{p.title}</h3>
                    <p>{p.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Languages */}
        <section className="pp-section">
          <div className="pp-container">
            <div className="pp-section-head">
              <h2 className="pp-section-title">12 languages across 3 continents</h2>
              <p className="pp-section-sub">From European favourites and Asian powerhouses to African heritage languages.</p>
            </div>
            <div className="about-langs">
              {languages.map((lang) => (
                <Link key={lang.id} href={`/learn?lang=${lang.id}`} className="about-lang">
                  <img src={lang.badge} alt="" className="about-lang-img" loading="lazy" />
                  <span className="about-lang-text">
                    <span className="about-lang-name">{lang.name}</span>
                    <span className="about-lang-native">{lang.nativeName}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="pp-section">
          <PageEditButton section="team" />
          <div className="pp-container">
            <div className="pp-section-head">
              <h2 className="pp-section-title">{aboutData.teamHeading || 'Leadership & Academic Team'}</h2>
              <p className="pp-section-sub">
                {aboutData.teamSubheading || 'Driven by passionate polyglots, educators, and software engineers.'}
              </p>
            </div>
            <div className="about-team">
              {(aboutData.teamMembers || []).map((member) => (
                <article key={member.name} className="about-member">
                  <div className="about-member-head">
                    <span className={`about-member-avatar ${member.roleClass === 'gold' ? 'is-gold' : ''}`} aria-hidden="true">
                      {member.initials}
                    </span>
                    <div>
                      <h3>{member.name}</h3>
                      <span className="about-member-role">{member.role}</span>
                    </div>
                  </div>
                  <p className="about-member-bio">{member.bio}</p>
                  {member.email && (
                    <a href={`mailto:${member.email}`} className="pp-btn pp-btn-outline about-member-email">
                      <Mail size={15} /> Email {member.name.split(' ')[0]}
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Call to action */}
        <section className="pp-container">
          <div className="about-cta pp-edit-anchor">
            <PageEditButton section="cta" />
            <div>
              <h2>{cta.heading || 'Ready to Speak a New Language?'}</h2>
              <p>{cta.subheading || 'Start today with bite-sized lessons, native audio, and interactive quizzes.'}</p>
            </div>
            <div className="about-cta-actions">
              <Link href={cta.primaryBtnUrl || '/signup'} className="pp-btn pp-btn-primary pp-btn-lg" id="about-cta-signup">
                {cta.primaryBtnText || 'Start Learning Free'}
              </Link>
              <Link href={cta.secondaryBtnUrl || '/learn'} className="pp-btn pp-btn-outline pp-btn-lg" id="about-cta-explore">
                {cta.secondaryBtnText || 'Explore Curriculum'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter source="about_footer" />
    </div>
    </PageEditProvider>
  );
}
