'use client';

import { useSyncExternalStore } from 'react';
import { EMPTY_PROGRESS, getProgress, subscribeToProgress } from './progress';

export const useProgress = () => useSyncExternalStore(subscribeToProgress, getProgress, () => EMPTY_PROGRESS);
