/** 이 휴대폰의 고유 번호 (공개 주소의 하루 횟수를 와이파이가 아니라 휴대폰마다 세기 위해, 프로필·행사방송 공용) */
export function deviceId() {
  try {
    let id = localStorage.getItem('marton-profile-device');
    if (!id || !/^[a-z0-9]{16,40}$/.test(id)) { id = crypto.randomUUID().replace(/-/g, ''); localStorage.setItem('marton-profile-device', id); }
    return id;
  } catch { return undefined; }
}
