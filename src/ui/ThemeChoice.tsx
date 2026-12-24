// The plan menu's Light, Dark or Automatic (UX26).
import { SegmentedChoice } from './inputs/SegmentedChoice';
import { chooseTheme, useThemeChoice, type ThemeChoice as Choice } from './theme';

const OPTIONS: readonly { value: Choice; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'auto', label: 'Automatic' },
];

export function ThemeChoice() {
  return (
    <div className="theme-choice">
      <SegmentedChoice
        legend="Colours"
        options={OPTIONS}
        value={useThemeChoice()}
        onChange={chooseTheme}
      />
    </div>
  );
}
