'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export function CloudSyncBoundary({ accountId, children }: { accountId: string; children: ReactNode }) {
  const pathname = usePathname(), query = useSearchParams();
  const primary = pathname === '/play' || pathname === '/room' || pathname === '/play/sky-palace' || (pathname === '/labs/cloudhaven-link' && query.get('launch') === '1');
  const [readyFor, setReadyFor] = useState('');
  const [failed, setFailed] = useState(false);
  const key = `${accountId}:${pathname}:${primary}:${query.get('cloud-sync') || ''}`;
  useEffect(() => {
    if (!primary) return;
    const controller = new AbortController();
    let runtime: { destroy(): void } | null = null;
    void (async () => {
      try {
        // Shared same-origin module, also used before the standalone island boots.
        // @ts-expect-error Authored browser module is served from public/.
        const { mountCloudSync } = await import(/* webpackIgnore: true */ '/cloud-sync/browser.mjs');
        if (controller.signal.aborted) return;
        runtime = await mountCloudSync({ accountId, signal: controller.signal });
        if (!controller.signal.aborted && runtime) setReadyFor(key);
      } catch { if (!controller.signal.aborted) setFailed(true); }
    })();
    return () => { controller.abort(); runtime?.destroy(); };
  }, [accountId, key, primary]);
  if (!primary || readyFor === key) return children;
  return <main className="game-shell" lang="zh-Hant" aria-busy={!failed}><h1>{failed ? '雲端存檔檢查未完成' : '正在準備你的進度'}</h1><p>{failed ? '原有進度沒有被清除。請重新載入再試。' : '請先確認自動存檔設定；載入完成後才會開始遊戲。'}</p>{failed && <button onClick={() => location.reload()}>重新載入</button>}</main>;
}
