// 로그인 없이 쓰는 공개 주소(/broadcast/ 등)의 하루 사용량 제한
// 매장 와이파이는 직원 모두가 같은 IP라서 휴대폰(기기 번호)마다 세고, 같은 IP 전체와 하루 전체에도 상한을 둔다
import { storeDayStart } from '../src/marton/shared';

export interface PublicGateOptions {
  /** true면 공개 주소를 닫는다 */
  closed: () => boolean;
  closedMessage: string;
  /** 휴대폰 한 대당 하루 사용량 */
  perDevice: () => number;
  /** 같은 IP(와이파이) 전체의 하루 사용량 */
  perNetwork: () => number;
  /** 모든 사람을 합친 하루 사용량 (요금 보호) */
  perDay: () => number;
  /** 안내 문구에 쓰는 이름 (예: '행사방송') */
  what: string;
}

export const isDeviceId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{16,40}$/.test(v);

/** weight만큼 쓰는 요청 앞에 붙이는 미들웨어를 만든다 (예: 원고 1, 다시 쓰기 0.5) */
export function publicGate(o: PublicGateOptions) {
  const used = new Map<string, number>();
  let day = 0;
  return (weight: number) => (req: any, res: any, next: () => void) => {
    if (o.closed()) return res.status(403).json({ error: o.closedMessage });
    const today = storeDayStart(Date.now());
    if (day !== today) { used.clear(); day = today; }
    const ip = String(req.ip || req.header?.('x-forwarded-for') || 'unknown');
    const device = isDeviceId(req.body?.device) ? req.body.device : '';
    const keys: [string, number, string][] = [
      [`d:${ip}|${device}`, o.perDevice(), `이 휴대폰에서는 오늘 ${o.what}을 더 만들 수 없습니다(하루 ${o.perDevice()}회분). 내일 다시 이용해 주세요.`],
      [`n:${ip}`, o.perNetwork(), `같은 와이파이(인터넷 연결)에서 오늘 ${o.what} 사용량을 다 썼습니다. 모바일 데이터로 바꾸거나 내일 다시 이용해 주세요.`],
      ['all', o.perDay(), `오늘 ${o.what} 전체 사용량을 다 썼습니다. 내일 다시 이용해 주세요.`],
    ];
    for (const [key, limit, msg] of keys) {
      if ((used.get(key) ?? 0) + weight > limit + 1e-9) return res.status(429).json({ error: msg });
    }
    for (const [key] of keys) used.set(key, (used.get(key) ?? 0) + weight);
    next();
  };
}
