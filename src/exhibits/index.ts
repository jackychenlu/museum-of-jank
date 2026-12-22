import type { Exhibit } from '../core/types';
import { coyoteTime } from './coyote-time';
import { paperWall } from './paper-wall';
import { lazyCamera } from './lazy-camera';
import { frozenForever } from './frozen-forever';
import { earlyJump } from './early-jump';
import { slowTrigger } from './slow-trigger';
import { cornerSqueeze } from './corner-squeeze';
import { oneWaySight } from './one-way-sight';
import { stutterStep } from './stutter-step';
import { loadedDeck } from './loaded-deck';

/** The order here is the order of the tour. */
export const exhibits: Exhibit[] = [
  coyoteTime, paperWall, lazyCamera, frozenForever, earlyJump,
  slowTrigger, cornerSqueeze, oneWaySight, stutterStep, loadedDeck,
];
