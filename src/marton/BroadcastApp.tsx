// 행사방송 공개 화면: /broadcast/ (로그인 없이 누구나 행사방송 만들기 화면만)
// 마트ON 앱(/marton/)과 주소 범위를 나눠서, 휴대폰에 마트ON이 설치돼 있어도 링크가 마트ON 첫 화면으로 빨려 들어가지 않는다
import { useCallback, useEffect, useState } from 'react';
import { cx } from './ui';
import BroadcastMaker from './screens/BroadcastMaker';

export const isBroadcastPath = (pathname: string) => pathname === '/broadcast' || pathname.startsWith('/broadcast/');

export default function BroadcastApp() {
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);
  // 관리자가 공개 주소를 닫았으면(MARTON_BROADCAST_PUBLIC=0) 화면 대신 안내만
  const [config, setConfig] = useState<{ closed: boolean; aiEnabled: boolean } | null>(null);
  useEffect(() => {
    fetch('/api/marton/config').then(r => r.json())
      .then(c => setConfig({ closed: Boolean(c?.broadcastClosed), aiEnabled: c?.aiEnabled !== false }))
      .catch(() => setConfig({ closed: false, aiEnabled: true }));
  }, []);
  const onError = useCallback((msg: string) => {
    setToast({ msg, error: true });
    window.setTimeout(() => setToast(t => (t?.msg === msg ? null : t)), 4000);
  }, []);

  useEffect(() => {
    document.title = '행사방송 만들기';
    // 운영 서버는 HTML에 이미 넣어 보내므로 없을 때(개발 서버)만 추가
    if (!document.querySelector('link[rel="manifest"]')) {
      const link = document.createElement('link');
      link.rel = 'manifest';
      link.href = '/broadcast/manifest.webmanifest';
      document.head.appendChild(link);
    }
  }, []);

  if (!config) return <div className="grid min-h-screen place-items-center bg-slate-50 text-slate-500">행사방송 여는 중…</div>;
  if (config.closed) return (
    <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center">
      <div className="max-w-sm space-y-2">
        <p className="text-4xl">🔒</p>
        <h1 className="text-lg font-bold text-slate-900">지금은 사용할 수 없습니다</h1>
        <p className="text-sm text-slate-600">관리자가 행사방송 공개 주소를 잠시 닫아 두었습니다. 관리자에게 문의해 주세요.</p>
      </div>
    </div>
  );
  return (
    <>
      {/* 공개 화면은 마트ON 행사상품 목록이 없으므로 전단 사진이나 직접 입력으로 시작한다 */}
      <BroadcastMaker items={[]} aiEnabled={config.aiEnabled} standalone onClose={() => { window.location.href = '/broadcast/'; }} onError={onError} />
      {toast && (
        <div className={cx('fixed inset-x-4 bottom-6 z-50 mx-auto max-w-md rounded-xl px-4 py-3 text-center text-sm font-semibold text-white shadow-lg', toast.error ? 'bg-red-600' : 'bg-slate-900')}>
          {toast.msg}
        </div>
      )}
    </>
  );
}
