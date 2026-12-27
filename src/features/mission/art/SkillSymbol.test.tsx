import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Skill } from '../rules/types';
import { SkillSymbol } from './SkillSymbol';

const SKILLS: readonly Skill[] = ['fight', 'treat', 'slip', 'hack'];

test('each skill has its own drawing, hidden from screen readers', () => {
  const drawings = SKILLS.map((skill) => {
    const { container } = render(<SkillSymbol skill={skill} size="large" />);
    const symbols = container.querySelectorAll('svg');
    expect(symbols).toHaveLength(1);
    expect(symbols[0]).toHaveAttribute('data-skill', skill);
    expect(symbols[0]).toHaveAttribute('aria-hidden', 'true');
    return symbols[0]?.innerHTML;
  });

  expect(new Set(drawings).size).toBe(SKILLS.length);
});
