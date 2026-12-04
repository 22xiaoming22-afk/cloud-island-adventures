'use client';
import {useEffect, type ReactNode} from 'react';

export function ReviewedGameLayout({children}: {children: ReactNode}){
  useEffect(() => {
    let mounted = true;
    let stop: (() => void) | undefined;
    void import('../../../outputs/sky-island-preview/rig/reviewedCopy.mjs').then(({mountReviewedCopy}) => {
      if (mounted) stop = mountReviewedCopy(document.body);
    });
    return () => { mounted = false; stop?.(); };
  }, []);
  return children;
}
