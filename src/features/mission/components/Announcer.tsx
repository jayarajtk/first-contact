import type { JSX } from 'react';

export type Announcement = { id: number; text: string };

/**
 * The one polite live region. It stays mounted, and each announcement is a new element, so
 * the same words are read again when the same thing happens again.
 */
export function Announcer({ announcement }: { announcement: Announcement }): JSX.Element {
  const { id, text } = announcement;

  return (
    <div role="status" className="visually-hidden">
      {text !== '' && <p key={id}>{text}</p>}
    </div>
  );
}
