import { notFound } from 'next/navigation';
import LearnScreen from '../../../components/LearnScreen';
import { isKnownSlug } from '../../../lib/learnTabs';

// /learn and its sections (/learn/cards, /learn/culture, /learn/exams, /learn/ranks).
// Unknown sections get a real 404 instead of silently showing the curriculum.
export default async function LearnPage({ params }) {
  const { tab } = await params;
  if (tab && (tab.length > 1 || !isKnownSlug(tab[0]))) {
    notFound();
  }
  return <LearnScreen />;
}
