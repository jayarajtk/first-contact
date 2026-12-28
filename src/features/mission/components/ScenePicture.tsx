import type { JSX } from 'react';
import { Backdrop } from '../art/Backdrop';
import { Icon } from '../art/Icon';
import { MoveMark } from '../art/MoveMark';
import { Person } from '../art/Person';
import { SkillSymbol } from '../art/SkillSymbol';
import { Hunter, Threat } from '../art/Threat';
import { BADGES } from '../content/copy';
import { skillName } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { riskTo, strikeOutlook } from '../rules/forecast';
import type { CharacterId, CrisisId, GameState } from '../rules/types';
import type { Move, SceneEffect } from './effects';
import styles from './ScenePicture.module.css';

/** The dangers that can come at someone. The others can only shake. */
const CHARGING: ReadonlySet<CrisisId> = new Set([
  'clinic',
  'ferry',
  'match',
  'rooftops',
  'serverRoom',
]);

/** What stands beside the word for how a turn went. */
const RESULT_SIGNS = { hit: 'burst', blocked: 'shield', unhurt: 'tick', free: 'tick' } as const;

type ScenePictureProps = {
  game: GameState;
  id: CharacterId;
  /** What the last move did here, if anything. */
  effect?: SceneEffect | undefined;
  /** Whether the hunter has just turned up here. */
  hunterArrives?: boolean;
  /** Whether they have just taken cover. */
  shieldRises?: boolean;
  /** The move they are seen to make, if any. */
  move?: Move | undefined;
  /** Changes with every move that touches this scene, so that the same effect can play twice running. */
  moveCount?: number;
  /** Whether a borrow being previewed would leave this character exposed. */
  aboutToLend?: boolean;
};

/**
 * One character's situation as a picture. The scene card says all of it in words too, so this
 * is hidden from screen readers.
 */
export function ScenePicture(props: ScenePictureProps): JSX.Element {
  const { game, id, effect, move, moveCount = 0, aboutToLend = false } = props;
  const { hunterArrives = false, shieldRises = false } = props;
  const { characters, maxHealth, exposedMultiplier } = game.mission;
  const { crisis, skill, steps } = characters[id];
  const { health, stepsCleared, activity, covered } = game.characters[id];
  const step = currentStep(game, id);
  const { localIn, hunter, blocked } = strikeOutlook(game, id);
  const struck = (localIn === 0 || hunter) && !blocked;
  // Cover blocks all damage, so there is nothing left for exposure to double.
  const exposed = (activity === 'lent' || aboutToLend) && !covered;

  const strikers = effect !== undefined && 'by' in effect ? effect.by : [];
  const risk = riskTo(game, id);
  // The hearts just lost, which break when the blow lands.
  const lost = effect?.type === 'hit' && !effect.settled ? effect.damage : 0;

  return (
    <div aria-hidden="true" className={styles.picture} data-risk={risk}>
      <Backdrop crisis={crisis} />
      {step !== null && (
        <div className={styles.threat} data-near={localIn === 0}>
          <div
            key={moveCount}
            data-charges={CHARGING.has(crisis)}
            data-recoil={effect?.type === 'cleared'}
            data-lunge={strikers.includes('crisis')}
          >
            <Threat crisis={crisis} near={localIn === 0} />
          </div>
        </div>
      )}
      {hunter && (
        <div className={styles.hunter} data-arriving={hunterArrives}>
          <div key={moveCount} data-lunge={strikers.includes('hunter')}>
            <Hunter />
          </div>
        </div>
      )}
      <div className={styles.person} data-light={`${id}.person`}>
        {exposed && <Cracks />}
        <div className={styles.pose}>
          <div
            key={moveCount}
            data-hit={effect?.type === 'hit' && !effect.settled}
            data-cheers={effect?.type === 'free' && !effect.settled}
            data-move={move}
          >
            <Person id={id} skill={skill} crop="body" />
          </div>
          {(risk === 'now' || risk === 'critical') && <Sweat />}
        </div>
        {move !== undefined && <MoveMark key={`move-${String(moveCount)}`} move={move} />}
        {covered && <Shield rising={shieldRises} />}
      </div>
      {exposed && <p className={styles.double}>{`x${String(exposedMultiplier)}`}</p>}
      {/* The doubling sits in the same place, and matters more. */}
      {!exposed && effect !== undefined && effect.type !== 'cleared' && (
        <p
          key={moveCount}
          className={styles.result}
          data-effect={effect.type}
          data-fresh={!effect.settled}
        >
          <Icon name={RESULT_SIGNS[effect.type]} />
          {effect.type === 'hit' ? `-${String(effect.damage)}` : BADGES[effect.type]}
        </p>
      )}
      <p className={styles.hearts} data-light={`${id}.hearts`}>
        {Array.from({ length: maxHealth }, (_, point) => (
          <span
            // A new heart each time, so that each loss is seen.
            key={point < health ? point : `${String(point)}-${String(moveCount)}`}
            data-full={point < health}
            data-breaks={point >= health && point < health + lost}
          >
            <Icon name="heart" />
          </span>
        ))}
      </p>
      {step === null ? (
        <p className={styles.clear} data-light={`${id}.skill`}>
          <Icon name="tick" />
        </p>
      ) : (
        <ol className={styles.steps} data-light={`${id}.skill`}>
          {steps.slice(stepsCleared).map((each, index) => (
            // Steps are cleared in order, so counting from the first one names each for good.
            <li key={stepsCleared + index} className={styles.step} data-now={index === 0}>
              <SkillSymbol skill={each} size={index === 0 ? 'large' : 'small'} />
              <span className={styles.word}>{skillName(each)}</span>
            </li>
          ))}
        </ol>
      )}
      {(localIn !== null || hunter) && (
        <p className={styles.badge} data-imminent={struck} data-light={`${id}.badge`}>
          <Icon name={blocked && (localIn === 0 || hunter) ? 'shield' : 'burst'} />
          <span>
            {badgeText(localIn, hunter, blocked)}
            {risk === 'critical' && <span className={styles.critical}>{BADGES.critical}</span>}
          </span>
        </p>
      )}
    </div>
  );
}

function badgeText(localIn: number | null, hunter: boolean, blocked: boolean): string {
  if (localIn === 0 || hunter) return blocked ? BADGES.blocked : BADGES.now;
  return BADGES.later(localIn ?? 0);
}

/** Beads of sweat, and the lines of someone shaking. */
function Sweat(): JSX.Element {
  return (
    <svg viewBox="0 0 110 126" className={styles.sweat} data-drawing="sweat">
      <path
        d="M28 4q-5 9 0 11 5-2 0-11zM82 10q-5 9 0 11 5-2 0-11z"
        fill="#dff4ff"
        stroke="#1a1a2a"
      />
      <path d="M12 50L2 46M12 62H1M12 74L2 78M98 50l10-4M98 62h11M98 74l10 4" />
    </svg>
  );
}

/** A broken outline round someone whose damage doubles. */
function Cracks(): JSX.Element {
  return (
    <svg viewBox="0 0 90 140" className={styles.cracks} data-drawing="cracks">
      <path d="M30 6L12 22l6 14L4 58l8 16-8 20 12 12-4 24M58 4l20 16-8 14 16 22-8 18 8 20-12 14 4 22" />
    </svg>
  );
}

function Shield({ rising }: { rising: boolean }): JSX.Element {
  return (
    <svg viewBox="0 0 90 100" className={styles.shield} data-drawing="shield" data-rising={rising}>
      <path d="M45 3l38 12v32c0 24-16 40-38 50C23 87 7 71 7 47V15z" />
      <path d="M45 3l38 12v32c0 24-16 40-38 50z" />
    </svg>
  );
}
