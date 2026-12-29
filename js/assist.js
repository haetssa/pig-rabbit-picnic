// 같은 구간에서 오래 막히거나 자주 넘어지면 더 자세한 힌트를 켠다
export const SLOW = 90, MANY = 5;
export class Assist {
  update(dt, key, falls) {
    if (key !== this.key) { this.key = key; this.t = 0; this.from = falls; }
    this.t += dt; return this.t >= SLOW || falls - this.from >= MANY;
  }
}
