import {useEffect, useState} from 'react';

// Automatically switches to laptop/desktop side-by-side layout when:
// 1. Viewport width >= 768px (laptop/tablet/desktop), OR
// 2. Device is rotated to landscape orientation with width >= 540px (phone rotated sideways!)
export function useIsDesktopLayout(): boolean {
  const getMatch = () => {
    if (typeof window === 'undefined') return true;
    const isWide = window.matchMedia('(min-width: 768px)').matches;
    const isLandscapePhone = window.matchMedia('(orientation: landscape) and (min-width: 540px)').matches;
    return isWide || isLandscapePhone;
  };

  const [isDesktop, setIsDesktop] = useState<boolean>(getMatch);

  useEffect(() => {
    const mqWide = window.matchMedia('(min-width: 768px)');
    const mqLand = window.matchMedia('(orientation: landscape) and (min-width: 540px)');

    const update = () => setIsDesktop(mqWide.matches || mqLand.matches);
    update();

    mqWide.addEventListener('change', update);
    mqLand.addEventListener('change', update);
    window.addEventListener('orientationchange', update);
    window.addEventListener('resize', update);

    return () => {
      mqWide.removeEventListener('change', update);
      mqLand.removeEventListener('change', update);
      window.removeEventListener('orientationchange', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return isDesktop;
}
