export const radius = 12;
export const step = 1 / 120;
const rollingAcceleration = 850;
const rollingResistance = 18;
export const wallRebound = 0.22;
const bumperRebound = 0.92;
const fallInset = radius * 0.45;
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function insideSlot(ball, { x, y, width, height, corner }) {
  // Signed distance to the rounded outline. Allow the ball to overhang the rim..
  const dx = Math.abs(ball.x - x - width / 2) - (width / 2 - corner);
  const dy = Math.abs(ball.y - y - height / 2) - (height / 2 - corner);
  const distance = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - corner;
  return distance <= -fallInset;
}

export class Maze {
  constructor(level) {
    this.level = level;
    this.reset();
  }

  reset() {
    this.ball = { ...this.level.start, vx: 0, vy: 0 };
  }

  move(axis, velocity, dt) {
    const ball = this.ball;
    const speed = ball[velocity];
    if (speed === 0) return;

    const horizontal = axis === "x";
    const forward = speed > 0;
    const target = ball[axis] + speed * dt;
    ball[axis] = target;
    let resolved = target;
    let rebound = wallRebound;
    let contactWall;

    // Test the same attempted move against every wall. At a join, keep the
    // first contact along that move and apply the bounce only once.
    for (const wall of this.level.walls) {
      const [x, y, width, height, factor = wallRebound] = wall;
      const dx = ball.x - clamp(ball.x, x, x + width);
      const dy = ball.y - clamp(ball.y, y, y + height);
      if (dx * dx + dy * dy >= radius * radius) continue;
      const offset = horizontal ? dy : dx;
      const reach = Math.sqrt(radius * radius - offset * offset);
      const near = horizontal ? x : y;
      const far = horizontal ? x + width : y + height;
      const contact = forward ? near - reach : far + reach;
      const firstContact = forward ? contact < resolved : contact > resolved;
      if (firstContact || (contact === resolved && factor > rebound)) {
        resolved = contact;
        rebound = factor;
        contactWall = wall;
      }
    }

    if (resolved !== target) {
      ball[axis] = resolved;
      this.recordImpact(Math.abs(speed), rebound > wallRebound ? "spring" : "wall");
      if (rebound > wallRebound && Math.abs(speed) >= 35) this.springHit = contactWall;
      ball[velocity] = -speed * rebound;
    }
  }

  recordImpact(speed, kind) {
    if (speed > this.impact) {
      this.impact = speed;
      this.impactKind = kind;
    }
  }

  bounceOff(bumper) {
    const ball = this.ball;
    const dx = ball.x - bumper.x;
    const dy = ball.y - bumper.y;
    const distance = Math.hypot(dx, dy);
    const separation = radius + bumper.radius;
    if (distance >= separation || distance === 0) return;
    const nx = dx / distance;
    const ny = dy / distance;
    const correctedX = bumper.x + nx * separation;
    const correctedY = bumper.y + ny * separation;
    // A bumper may push toward a wall. Keep the last wall-safe position
    // when there isn't room for the full correction.
    const blocked = this.level.walls.some(([x, y, width, height]) => {
      const wallDx = correctedX - clamp(correctedX, x, x + width);
      const wallDy = correctedY - clamp(correctedY, y, y + height);
      return wallDx * wallDx + wallDy * wallDy < radius * radius - 1e-8;
    });
    if (!blocked) {
      ball.x = correctedX;
      ball.y = correctedY;
    }
    const approach = ball.vx * nx + ball.vy * ny;
    if (approach < 0) {
      const impact = -approach;
      // Require a deliberate hit so resting against a bumper doesn't launch the ball repeatedly.
      const poweredHit = bumper.kick > 0 && impact >= 18 && !blocked;
      const impulse = (1 + bumperRebound) * impact + (poweredHit ? bumper.kick : 0);
      ball.vx += impulse * nx;
      ball.vy += impulse * ny;
      this.recordImpact(impact, poweredHit ? "powered-bumper" : "bumper");
      if (poweredHit || impact >= 35) this.bumperHit = bumper;
    }
  }

  advance(tilt, dt) {
    this.impact = 0;
    this.impactKind = "wall";
    this.springHit = null;
    this.bumperHit = null;
    const ball = this.ball;
    ball.vx += tilt.x * rollingAcceleration * dt;
    ball.vy += tilt.y * rollingAcceleration * dt;

    // Rolling resistance removes a fixed amount of speed per second.
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 0) {
      const retainedSpeed = Math.max(0, speed - rollingResistance * dt) / speed;
      ball.vx *= retainedSpeed;
      ball.vy *= retainedSpeed;
    }

    // Keep each move short enough to detect walls and holes at high speed.
    const slices = Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vy) * dt / (radius / 2)));
    const sliceTime = dt / slices;
    const { width, height, goal, traps, slots = [], bumpers = [] } = this.level;
    const catches = hole => Math.hypot(ball.x - hole.x, ball.y - hole.y) <= hole.radius - fallInset;
    for (let slice = 0; slice < slices; slice++) {
      this.move("x", "vx", sliceTime);
      this.move("y", "vy", sliceTime);
      for (const bumper of bumpers) this.bounceOff(bumper);
      if (catches(goal)) return { goal: true, x: goal.x, y: goal.y };
      const trap = traps.find(catches);
      if (trap) return { trap: true, x: trap.x, y: trap.y };
      if (slots.some(slot => insideSlot(ball, slot))) return { trap: true, x: ball.x, y: ball.y };
      if (ball.x < 0 || ball.x > width || ball.y < 0 || ball.y > height) {
        return { x: ball.x + ball.vx * 0.1, y: ball.y + ball.vy * 0.1 };
      }
    }
    return null;
  }
}
