// Node 서버와 Cloudflare Worker가 같이 쓰는 웹 응답 조각

/** 화면 종류: 마트ON 앱 / 프로필 사진 공개 화면(/profile/) / 행사방송 공개 화면(/broadcast/) */
export type PageKind = 'marton' | 'profile' | 'broadcast';
const PAGES: Record<PageKind, { title: string; short: string; manifest: string }> = {
  marton: { title: '마트ON', short: '마트ON', manifest: '/marton/manifest.webmanifest' },
  profile: { title: '프로필 사진 만들기', short: '프로필 사진', manifest: '/profile/manifest.webmanifest' },
  broadcast: { title: '행사방송 만들기', short: '행사방송', manifest: '/broadcast/manifest.webmanifest' },
};

/**
 * 화면 HTML: 설치 앱 정보(매니페스트·아이콘)를 직접 넣어 설치 버튼·스토어 패키징 도구가 JS 없이도 인식하게 한다.
 * 프로필·행사방송은 홈 화면에 각각 따로 앱으로 추가된다
 */
export function martonHtml(indexHtml: string, kind: PageKind = 'marton') {
  const page = PAGES[kind];
  return indexHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${page.title}</title>`)
    .replace('</head>', [
      `<link rel="manifest" href="${page.manifest}" />`,
      '<meta name="theme-color" content="#1d4ed8" />',
      '<meta name="description" content="말하면 연결하고, 찍으면 알려주고, 요청하면 처리되는 매장 AI" />',
      '<link rel="icon" type="image/png" href="/marton/favicon-48.png" />',
      '<link rel="apple-touch-icon" href="/marton/apple-touch-icon.png" />',
      '<meta name="apple-mobile-web-app-capable" content="yes" />',
      '<meta name="mobile-web-app-capable" content="yes" />',
      `<meta name="apple-mobile-web-app-title" content="${page.short}" />`,
      '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
      '</head>',
    ].join('\n'));
}

export const isMartonPage = (pathname: string) => pathname === '/marton' || pathname === '/marton/';
// 프로필 사진 공개 화면: 마트ON 앱 주소 범위(/marton/) 밖에 둬서 설치된 마트ON 앱이 링크를 가로채지 않게 한다
export const isProfilePage = (pathname: string) => pathname === '/profile' || pathname === '/profile/';
// 행사방송 공개 화면도 마트ON 앱 범위 밖에 둔다 (설치된 마트ON 앱이 링크를 가로채 첫 화면을 띄우지 않게)
export const isBroadcastPage = (pathname: string) => pathname === '/broadcast' || pathname === '/broadcast/';
/** 이 주소가 어떤 화면인지 (마트ON·프로필·행사방송 화면이 아니면 null) */
export const pageKind = (pathname: string): PageKind | null =>
  isProfilePage(pathname) ? 'profile' : isBroadcastPage(pathname) ? 'broadcast' : isMartonPage(pathname) ? 'marton' : null;

/** 안드로이드 앱(TWA) 패키지와 웹 주소 연결 — 주소창 없는 전체화면 앱으로 실행. 설정이 없으면 null */
export function assetLinks(pkg?: string, sha256?: string) {
  const fingerprints = (sha256 || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!pkg || !fingerprints.length) return null;
  return [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: pkg, sha256_cert_fingerprints: fingerprints },
  }];
}

/** 모든 응답에 붙이는 보안 헤더 (다른 사이트 안에 몰래 띄우기, 파일 형식 속이기, 주소의 로그인 정보 유출 막기) */
export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000',
  'Cross-Origin-Opener-Policy': 'same-origin',
};
