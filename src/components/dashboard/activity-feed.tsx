import type { RecentActivityItem } from '@/lib/data/dashboard';
import { AppIcon, type AppIconName } from './app-icon';

const KIND: Record<RecentActivityItem['type'], { icon: AppIconName; verb: string }> = {
  lesson: { icon: 'learning', verb: 'Finished' },
  webinar_purchase: { icon: 'tickets', verb: 'Ticket for' },
  quiz: { icon: 'quiz', verb: 'Quiz:' },
  content_quiz: { icon: 'quiz', verb: 'Quiz:' },
  case_quiz: { icon: 'case', verb: 'Case study:' },
};

export function ActivityList({ items }: { items: RecentActivityItem[] }): React.ReactElement {
  return (
    <ul className="app-log">
      {items.map((item) => (
        <li key={`${item.type}-${item.at}-${item.title}`}>
          <AppIcon name={KIND[item.type].icon} />
          <span>
            {KIND[item.type].verb} {item.title}
            <small>{item.meta}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}
