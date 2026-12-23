// Opens the "How this works" page, at an entry or at the top (HW5 to HW7).
// The app shell provides it; without one (a screen drawn alone in a test) it
// does nothing.
import { createContext, useContext } from 'react';
import type { HowTarget } from '../content/howItWorks';

export type OpenHow = (entry?: HowTarget) => void;

export const HowItWorksContext = createContext<OpenHow>(() => {});

export const useOpenHow = (): OpenHow => useContext(HowItWorksContext);
