// 덤불 속에 숨은 아이템. 바닥에 나온 뒤 불꽃에 닿으면 탄다(씨앗은 타지 않는다).
export const ITEMS = {
  fire: { name: '불씨', desc: '불꽃이 한 칸 길어진다' },
  bomb: { name: '도토리 주머니', desc: '한꺼번에 놓는 도토리가 하나 는다' },
  speed: { name: '바람 깃털', desc: '걸음이 빨라진다' },
  shield: { name: '잎사귀 방패', desc: '한 번 막아 준다' },
  heart: { name: '하트', desc: '하트가 하나 찬다' },
  time: { name: '모래시계', desc: '남은 시간이 30초 는다' },
  thorn: { name: '밤송이', desc: '다음 세 번은 불꽃이 덤불을 뚫고 두 칸 더 간다' },
  honey: { name: '꿀 도토리', desc: '다음 세 번은 터진 자리에 꿀이 남아 적이 느려진다' },
  seed: { name: '숲의 씨앗', desc: '모두 모으면 굴이 열린다' },
};
export const LIMITS = { power: 8, bombs: 8, speed: 4 };
export const BASE_SPEED = 3.6, SPEED_STEP = 0.5; // 칸/초

export const freshStats = () => ({ power: 1, bombs: 1, speed: 0, shield: 0 });
export const moveSpeed = (stats) => BASE_SPEED + SPEED_STEP * stats.speed;
// 아이템 하나를 먹은 결과. 바뀌었으면 true(다 찼으면 점수만)
export function applyItem(stats, type, game = null, p = null) {
  const up = (k) => { if (stats[k] >= LIMITS[k]) return false; stats[k]++; return true; };
  switch (type) {
    case 'fire': return up('power');
    case 'bomb': return up('bombs');
    case 'speed': return up('speed');
    case 'shield': if (stats.shield >= 1) return false; stats.shield = 1; return true;
    case 'time': if (!game) return false; game.timeLeft += 30; return true;
    case 'heart': if (!p || p.hp >= p.maxHp) return false; p.hp++; return true;
    case 'thorn': case 'honey': if (!p) return false; p.ammo = { kind: type, n: p.ammo?.kind === type ? p.ammo.n + 3 : 3 }; return true;
    case 'seed': if (!game?.goal) return false; game.goal.n++; return true;
    default: return false;
  }
}
export function absorbHit(stats) { if (stats.shield > 0) { stats.shield = 0; return true; } return false; }
