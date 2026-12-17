import { KNOWLEDGE_LESSONS } from '@/data/curriculum';
import LessonReaderClient from './LessonReaderClient';

export function generateStaticParams() {
  return KNOWLEDGE_LESSONS.map((lesson) => ({ lessonId: lesson.id }));
}

export default function LessonReaderPage() {
  return <LessonReaderClient />;
}
