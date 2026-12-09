import { clamp, radius, wallRebound } from "./physics.js";

export const margin = 8;
export const spawnDuration = 0.5;
export const impactGlowDuration = 0.2;

export function createRenderer(canvas, portrait, impactGlows) {
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function buildWallPaths(walls) {
    const fill = new Path2D();
    const outline = new Path2D();
    for (const [x, y, width, height] of walls) fill.rect(x, y, width, height);

    // Subdivide at every wall edge so partially shared edges split at the junction.
    const xs = [...new Set(walls.flatMap(([x, , width]) => [x, x + width]))].sort((a, b) => a - b);
    const ys = [...new Set(walls.flatMap(([, y, , height]) => [y, y + height]))].sort((a, b) => a - b);
    const covered = ys.slice(0, -1).map((top, row) => xs.slice(0, -1).map((left, col) =>
      walls.some(([x, y, width, height]) =>
        left >= x && xs[col + 1] <= x + width && top >= y && ys[row + 1] <= y + height)));

    function edge(x1, y1, x2, y2) {
      outline.moveTo(x1, y1);
      outline.lineTo(x2, y2);
    }

    covered.forEach((cells, row) => cells.forEach((inside, col) => {
      if (!inside) return;
      const [left, right] = [xs[col], xs[col + 1]];
      const [top, bottom] = [ys[row], ys[row + 1]];
      // Draw only boundaries between a wall cell and empty space.
      if (!covered[row - 1]?.[col]) edge(left, top, right, top);
      if (!covered[row + 1]?.[col]) edge(left, bottom, right, bottom);
      if (!cells[col - 1]) edge(left, top, left, bottom);
      if (!cells[col + 1]) edge(right, top, right, bottom);
    }));

    return { fill, outline };
  }

  function strokeHazard(width, drawStroke) {
    ctx.save();
    ctx.strokeStyle = "#596e7b";
    ctx.lineWidth = width;
    ctx.setLineDash([6, 6]);
    drawStroke();
    ctx.restore();
  }

  function drawHole(hole, isGoal) {
    const { x, y, radius } = hole;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    const gradient = ctx.createLinearGradient(x, y - radius, x, y + radius);
    gradient.addColorStop(0, "#080d13");
    gradient.addColorStop(1, isGoal ? "#16352f" : "#1d131c");
    ctx.fillStyle = gradient;
    ctx.fill();
    if (isGoal) {
      ctx.strokeStyle = "#78f3c7";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, radius + 7, 0, 2 * Math.PI);
      ctx.strokeStyle = "#78f3c794";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // Draw real gaps in the curved rim so they survive canvas scaling.
      const dashCount = Math.max(4, Math.round(2 * Math.PI * radius / 16));
      const spacing = 2 * Math.PI / dashCount;
      ctx.beginPath();
      for (let i = 0; i < dashCount; i++) {
        const start = i * spacing;
        ctx.moveTo(x + radius * Math.cos(start), y + radius * Math.sin(start));
        ctx.arc(x, y, radius, start, start + spacing * 0.48);
      }
      ctx.strokeStyle = "#91a4af";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawGoalPulse({ x, y, elapsed, score }, level) {
    const still = reducedMotion.matches;
    const progress = clamp(elapsed / 0.78, 0, 1);
    const radius = level.goal.radius;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, level.width, level.height);
    ctx.clip();

    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.8);
    glow.addColorStop(0, "#78f3c7b0");
    glow.addColorStop(1, "#78f3c700");
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 3, y - radius * 3, radius * 6, radius * 6);

    const rings = score.record ? ["#78f3c7", "#ffe193"] : ["#78f3c7"];
    rings.forEach((color, i) => {
      const wave = clamp((progress - i * 0.16) / (1 - i * 0.16), 0, 1);
      ctx.beginPath();
      ctx.arc(x, y, radius + (still ? 8 + i * 9 : wave * 310), 0, Math.PI * 2);
      ctx.globalAlpha = (1 - wave) * (still ? 0.65 : 0.9);
      ctx.strokeStyle = color;
      ctx.lineWidth = still ? 3 : 7 - wave * 5;
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawImpactGlow(obstacle, fill, halo, scale, shape) {
    const remaining = impactGlows.get(obstacle);
    if (remaining === undefined) return;
    ctx.save();
    ctx.globalAlpha = 0.85 * remaining / impactGlowDuration;
    ctx.fillStyle = fill;
    if (!reducedMotion.matches) {
      ctx.shadowColor = halo;
      ctx.shadowBlur = 16 * scale;
    }
    shape();
    ctx.restore();
  }

  function draw(maze, falling, spawnRemaining, wallPaths) {
    const { width, height, start, goal, traps, walls, slots = [], bumpers = [] } = maze.level;
    const sx = canvas.width / ((portrait.matches ? height : width) + 2 * margin);
    const sy = canvas.height / ((portrait.matches ? width : height) + 2 * margin);
    if (portrait.matches) {
      ctx.setTransform(0, sy, -sx, 0, (height + margin) * sx, margin * sy);
    } else {
      ctx.setTransform(sx, 0, 0, sy, margin * sx, margin * sy);
    }
    ctx.clearRect(-margin, -margin, width + margin * 2, height + margin * 2);

    const slate = ctx.createLinearGradient(0, 0, width * 0.6, height);
    slate.addColorStop(0, "#24323d");
    slate.addColorStop(1, "#131e29");
    ctx.fillStyle = slate;
    ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#a9c5d01a";
    ctx.beginPath();
    for (let x = 20; x < width; x += 20) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 20; y < height; y += 20) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    strokeHazard(1, () => ctx.strokeRect(0, 0, width, height));

    ctx.beginPath();
    ctx.arc(start.x, start.y, 22, 0, Math.PI * 2);
    ctx.strokeStyle = "#aabfc9";
    ctx.setLineDash([3, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#435b69";
    ctx.fill(wallPaths.fill);
    for (const wall of walls) {
      const [x, y, width, height, rebound = wallRebound] = wall;
      if (rebound <= wallRebound) continue;
      ctx.fillStyle = "#aa91e8";
      ctx.fillRect(x, y, width, height);
      drawImpactGlow(wall, "#e3d5ff", "#c39bff", Math.max(sx, sy),
        () => ctx.fillRect(x, y, width, height));
    }
    ctx.strokeStyle = "#7794a2";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "square";
    ctx.stroke(wallPaths.outline);
    ctx.lineCap = "butt";
    for (const bumper of bumpers) {
      const { x, y, radius } = bumper;
      const powered = bumper.kick > 0;
      const rim = powered ? "#58c7ff" : "#ffc979";
      const hit = powered ? (impactGlows.get(bumper) ?? 0) / impactGlowDuration : 0;
      const animate = powered && !reducedMotion.matches;
      const drawnRadius = radius + (animate ? 4 * hit * hit : 0);
      const breath = animate ? (1 - Math.cos(performance.now() * 2 * Math.PI / 1400)) / 2 : 0.5;

      ctx.beginPath();
      ctx.arc(x, y, drawnRadius, 0, 2 * Math.PI);
      ctx.fillStyle = powered ? "#163550" : "#4c3527";
      ctx.fill();
      if (powered) {
        const glowRadius = drawnRadius * (0.50 + 0.50 * breath);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
        glow.addColorStop(0, "#82e5ff");
        glow.addColorStop(0.55, "#309fffad");
        glow.addColorStop(1, "#309fff00");
        ctx.save();
        ctx.globalAlpha = 0.18 + 0.74 * breath;
        ctx.fillStyle = glow;
        ctx.fill();
        ctx.restore();
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = rim;
      ctx.stroke();
      drawImpactGlow(bumper, powered ? "#b9f1ff" : "#ffdda0",
        powered ? "#44bfff" : "#ffae50", Math.max(sx, sy), () => ctx.fill());
      ctx.beginPath();
      ctx.arc(x, y, radius * (powered ? 0.25 + 0.19 * breath : 0.48), 0, 2 * Math.PI);
      ctx.fillStyle = powered ? "#a3eaff" : rim;
      if (powered) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.35 + 0.65 * breath, hit);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fill();
      }
    }
    for (const slot of slots) {
      ctx.beginPath();
      ctx.roundRect(slot.x, slot.y, slot.width, slot.height, slot.corner);
      ctx.fillStyle = "#100e19";
      ctx.fill();
      strokeHazard(2, () => ctx.stroke());
    }
    for (const trap of traps) drawHole(trap, false);
    drawHole(goal, true);
    if (falling?.goal) drawGoalPulse(falling, maze.level);

    const progress = falling ? Math.min(falling.elapsed / 0.32, 1) : 0;
    const { x, y } = maze.ball;
    if (progress === 1) return;
    const spawnProgress = 1 - spawnRemaining / spawnDuration;
    if (spawnRemaining > 0) {
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - spawnProgress);
      ctx.strokeStyle = "#78f3c7";
      ctx.lineWidth = 2;
      const ringRadius = reducedMotion.matches ? radius + 14 : radius + 24 * (1 - spawnProgress);
      ctx.beginPath();
      ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(falling ? x + (falling.x - x) * progress : x,
      falling ? y + (falling.y - y) * progress : y);
    ctx.scale(1 - progress, 1 - progress);
    ctx.globalAlpha = (1 - progress) * spawnProgress;
    ctx.fillStyle = "#080d1399";
    ctx.beginPath();
    ctx.ellipse(2, 6, radius, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    const ceramic = ctx.createRadialGradient(-3, -5, 0, 0, 0, radius);
    ceramic.addColorStop(0, "#f5fafb");
    ceramic.addColorStop(0.58, "#dce8ed");
    ceramic.addColorStop(0.84, "#b0c5d1");
    ceramic.addColorStop(1, "#839cab");
    ctx.fillStyle = ceramic;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return { buildWallPaths, draw };
}
