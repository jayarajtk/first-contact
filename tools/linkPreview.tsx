import type { JSX } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/app/global.css';
import { Backdrop } from '../src/features/mission/art/Backdrop';
import { Logo } from '../src/features/mission/art/Logo';
import { Person } from '../src/features/mission/art/Person';
import { FIRST_CONTACT } from '../src/features/mission/rules/firstContact';
import { CHARACTER_IDS } from '../src/features/mission/rules/types';
import styles from './linkPreview.module.css';

/** The picture shown with a shared link. `pnpm link-preview` photographs it. */
function LinkPreview(): JSX.Element {
  return (
    <main className={styles.picture}>
      <h1 className={styles.title}>
        <Logo />
        {FIRST_CONTACT.title}
      </h1>
      <p className={styles.line}>Four strangers. One connection. Get all four out.</p>
      <div className={styles.scenes}>
        {CHARACTER_IDS.map((id) => {
          const { skill, crisis } = FIRST_CONTACT.characters[id];
          return (
            <div key={id} data-skill={skill} className={styles.scene}>
              <Backdrop crisis={crisis} />
              <div className={styles.person}>
                <Person id={id} skill={skill} crop="body" />
              </div>
              <span className={styles.node} />
            </div>
          );
        })}
        <span className={styles.link} />
      </div>
    </main>
  );
}

const root = document.getElementById('root');
if (root === null) throw new Error('There is no #root element to draw in.');
createRoot(root).render(<LinkPreview />);
