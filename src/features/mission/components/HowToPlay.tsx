import { useId, useRef, useState, type JSX, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Icon, type IconName } from '../art/Icon';
import { SkillSymbol } from '../art/SkillSymbol';
import { howToPlay } from '../content/howToPlay';
import type { MissionDef, Skill } from '../rules/types';
import styles from './HowToPlay.module.css';

type HowToPlayProps = {
  mission: MissionDef;
  onOpen: () => void;
  /** Settings to keep in the panel, where there is no room for them outside it. */
  settings?: ReactNode;
};

/** A button that opens the rules over the board. The game underneath is left as it was. */
export function HowToPlay({ mission, onOpen, settings }: HowToPlayProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <>
      <button
        type="button"
        className={`with-icon ${styles.open ?? ''}`}
        onClick={() => {
          // The contents must be there before they can take the focus.
          flushSync(() => {
            setOpen(true);
            onOpen();
          });
          dialogRef.current?.showModal();
          // From the top, rather than from the Close button.
          titleRef.current?.focus();
        }}
      >
        <Icon name="help" />
        How to play
      </button>
      {/* The browser keeps the focus inside, closes it on Escape and gives the focus back. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className={styles.dialog}
        onClose={() => {
          setOpen(false);
        }}
      >
        {open && (
          <>
            <div className={styles.header}>
              <h2 id={titleId} ref={titleRef} tabIndex={-1} className={styles.title}>
                How to play
              </h2>
              {settings}
              <button
                type="button"
                className={`with-icon ${styles.open ?? ''}`}
                onClick={() => {
                  dialogRef.current?.close();
                }}
              >
                <Icon name="cross" />
                Close
              </button>
            </div>
            {howToPlay(mission).map(({ title, text = [], terms = [] }) => (
              <section key={title}>
                <h3 className={styles.heading}>{title}</h3>
                {text.map((sentence) => (
                  <p key={sentence} className={styles.text}>
                    {sentence}
                  </p>
                ))}
                {terms.length > 0 && (
                  <dl className={styles.terms}>
                    {terms.map(({ term, meaning, sign }) => (
                      <div key={term} className={styles.row}>
                        <dt className={styles.term}>
                          <Sign sign={sign} />
                          {term}
                        </dt>
                        <dd className={styles.meaning}>{meaning}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            ))}
          </>
        )}
      </dialog>
    </>
  );
}

/** The picture that a term goes by on the board. The space for it stays, so terms line up. */
function Sign({ sign }: { sign: Skill | IconName | undefined }): JSX.Element {
  return (
    <span aria-hidden="true" className={styles.sign}>
      {isSkill(sign) && <SkillSymbol skill={sign} size="small" />}
      {sign !== undefined && !isSkill(sign) && <Icon name={sign} />}
    </span>
  );
}

function isSkill(sign: Skill | IconName | undefined): sign is Skill {
  return sign === 'fight' || sign === 'treat' || sign === 'slip' || sign === 'hack';
}
