import Link from 'next/link';
import type { ActivityItem, ActivityKind } from '@/lib/data/activity';
import { AppIcon, type AppIconName } from './app-icon';

const KIND: Record<ActivityKind, { icon: AppIconName; text: string }> = {
  lesson: { icon: 'learning', text: 'Lesson finished' },
  quiz: { icon: 'quiz', text: 'Quiz' },
  material: { icon: 'quiz', text: 'Quiz' },
  case: { icon: 'case', text: 'Case study' },
  webinar: { icon: 'tickets', text: 'Webinar ticket' },
  certificate: { icon: 'certificates', text: 'Certificate earned' },
  final: { icon: 'quiz', text: 'Final quiz' },
  award: { icon: 'certificates', text: 'Certificate earned' },
};

interface ActivityListProps {
  items: ActivityItem[];
  /** Say the day as well as the time, for a list that is not grouped by day. */
  withDay?: boolean;
}

export function ActivityList({ items, withDay = false }: ActivityListProps): React.ReactElement {
  return (
    <ul className="app-log">
      {items.map((item) => (
        <li key={item.key} data-key={item.key}>
          <AppIcon name={KIND[item.kind].icon} />
          <span>
            {item.href ? <Link href={item.href}>{item.title}</Link> : item.title}
            <small>
              {KIND[item.kind].text}, {withDay ? `${/^(Today|Yesterday)$/.test(item.dayLabel) ? item.dayLabel.toLowerCase() : item.dayLabel} at ${item.time}` : item.time}
            </small>
          </span>
          {item.score === null ? null : (
            <b className={item.passed ? 'is-passed' : ''}>
              {item.score}%<span className="mu-visually-hidden">{item.passed ? ', passed' : ', not passed'}</span>
            </b>
          )}
        </li>
      ))}
    </ul>
  );
}
