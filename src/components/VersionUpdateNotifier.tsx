import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface Release {
  version: string;
  buildTime: number;
}

const buildTime = Number(import.meta.env.APP_BUILD_TIME);

export function VersionUpdateNotifier() {
  const { pathname } = useLocation();
  const enabled = !pathname.startsWith('/public/') && !pathname.startsWith('/invite/');
  const [release, setRelease] = useState<Release | null>(null);
  const [dismissedBuild, setDismissedBuild] = useState(0);

  useEffect(() => {
    if (!import.meta.env.PROD || !enabled) return;

    let pending: AbortController | null = null;
    const checkRelease = async () => {
      if (pending || document.visibilityState === 'hidden') return;

      const controller = new AbortController();
      pending = controller;
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'version.json', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return;

        const nextRelease = await response.json();
        if (
          !controller.signal.aborted &&
          typeof nextRelease?.version === 'string' &&
          /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(nextRelease.version) &&
          typeof nextRelease.buildTime === 'number' &&
          Number.isFinite(nextRelease.buildTime) &&
          nextRelease.buildTime > buildTime
        ) {
          setRelease(previous => (
            previous && previous.buildTime >= nextRelease.buildTime ? previous : nextRelease
          ));
        }
      } catch {
        // Background checks retry on the next interval or when the tab returns.
      } finally {
        pending = null;
      }
    };

    void checkRelease();
    const interval = window.setInterval(checkRelease, 60_000);
    document.addEventListener('visibilitychange', checkRelease);
    window.addEventListener('focus', checkRelease);
    return () => {
      pending?.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', checkRelease);
      window.removeEventListener('focus', checkRelease);
    };
  }, [enabled]);

  if (!enabled || !release || release.buildTime === dismissedBuild) return null;

  return (
    <aside aria-label="Software update" className="fixed inset-x-4 bottom-4 z-[90] rounded-xl border border-slate-200 bg-white text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 p-4 shadow-xl sm:left-auto sm:right-5 sm:w-80">
      <div role="status">
        <p className="text-sm font-semibold">Version {release.version} is available</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Refresh when you’re ready to load the update.</p>
      </div>
      <div className="mt-3 flex gap-2 text-sm font-medium">
        <button type="button" onClick={() => setDismissedBuild(release.buildTime)} className="cursor-pointer rounded-md border border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 px-3 py-2">Later</button>
        <button type="button" onClick={() => window.location.reload()} className="cursor-pointer rounded-md bg-blue-700 text-white hover:bg-blue-800 px-3 py-2">Refresh</button>
      </div>
    </aside>
  );
}
