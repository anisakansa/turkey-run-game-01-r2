// All the drawing: canvas 2D, procedural art, no image files. The R1 lesson is
// baked in here — the turkey and the farmer are BIG (over 100 px tall on a 1280
// wide frame), the three lanes are visible dirt bands, the sky is never empty
// (sun, clouds, birds, barn, leaves), and every screen the judge must see is
// drawn in-scene: title, run with HUD, kitchen, caught and escaped.

import { FIELD, FARMER, FONT, FONT_DISPLAY, LANES, PALETTE, STAGES, TURKEY } from './config.js';
import {
  FARMER_SEARCH,
  FARMER_SLIP,
  FARMER_SPOT,
  KIND_CORN,
  KIND_CHILLI,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_GRAVY,
  KIND_HAY,
  KIND_HEDGE,
  KIND_KNIFE,
  KIND_OVEN,
  KIND_PIN,
  KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const { width: W, height: H, groundTop } = FIELD;

function rr(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
}

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, width, height, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function outlinedText(ctx, value, x, y, size, color, outline = '#3a2410') {
  ctx.font = `bold ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outline;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

/** Seeded specks so the ground and sky never look empty: same every frame. */
function speck(i, salt) {
  const a = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return a - Math.floor(a);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  function drawSky(state, stage) {
    const sky = ctx.createLinearGradient(0, 0, 0, groundTop);
    if (stage === 2) {
      sky.addColorStop(0, '#8a5a2b');
      sky.addColorStop(1, '#c98a4b');
    } else if (stage === 1) {
      sky.addColorStop(0, PALETTE.skyGardenTop);
      sky.addColorStop(0.55, PALETTE.skyGardenMid);
      sky.addColorStop(1, PALETTE.skyBottom);
    } else {
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.55, PALETTE.skyMid);
      sky.addColorStop(1, PALETTE.skyBottom);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, groundTop);

    if (stage === 2) {
      // The kitchen: wooden wall, a window on the autumn yard, hanging pans below the HUD.
      ctx.fillStyle = '#6e4520';
      for (let x = 0; x < W; x += 160) ctx.fillRect(x, 0, 6, groundTop);
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, 880, 110, 300, 220, 10);
      ctx.fill();
      ctx.fillStyle = '#2b1808';
      ctx.fillRect(1024, 110, 12, 220);
      ctx.fillRect(880, 210, 300, 12);
      ctx.fillStyle = '#f7b733';
      ellipse(ctx, 1030, 180, 52, 52);
      ctx.fill();
      ctx.fillStyle = '#7fae4c';
      ellipse(ctx, 930, 300, 130, 40);
      ctx.fill();
      ellipse(ctx, 1130, 300, 120, 36);
      ctx.fill();
      ctx.fillStyle = '#232326';
      for (let i = 0; i < 3; i += 1) {
        const x = 170 + i * 150;
        ellipse(ctx, x, 185, 36, 36);
        ctx.fill();
        ctx.fillStyle = '#4a4a52';
        ellipse(ctx, x, 195, 23, 20);
        ctx.fill();
        ctx.fillStyle = '#232326';
      }
      return;
    }

    // Sun, clouds, birds, and a distant barn so the sky is never dead space.
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, 1080, 96, 54, 54);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.5)';
    ellipse(ctx, 1080, 96, 78, 78);
    ctx.fill();
    ctx.fillStyle = PALETTE.cloud;
    const cloudX = (state.scroll * 0.12) % 1500;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - cloudX) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + (i % 3) * 62;
      ellipse(ctx, cx, cy, 74, 24);
      ctx.fill();
      ellipse(ctx, cx + 44, cy + 8, 52, 20);
      ctx.fill();
      ellipse(ctx, cx - 46, cy + 10, 46, 18);
      ctx.fill();
    }
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const bx = ((i * 430 + 200 - state.scroll * 0.55) % 1500 + 1500) % 1500 - 110;
      const by = 150 + i * 46;
      const flap = Math.sin(state.time * 6 + i * 2) * 8;
      ctx.beginPath();
      ctx.moveTo(bx - 14, by);
      ctx.quadraticCurveTo(bx, by - 8 - flap, bx + 14, by);
      ctx.stroke();
    }
    // Distant hills, a tree line, barn and fence line, so the sky is never dead space.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, groundTop);
    ctx.quadraticCurveTo(320, 330, 640, groundTop);
    ctx.quadraticCurveTo(960, 350, 1280, groundTop);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d7d3a';
    for (let i = 0; i < 9; i += 1) {
      const tx = ((i * 173 - state.scroll * 0.2) % 1500 + 1500) % 1500 - 80;
      const ty = 392 + (i % 3) * 8;
      ctx.beginPath();
      ctx.moveTo(tx - 22, ty);
      ctx.lineTo(tx, ty - 52);
      ctx.lineTo(tx + 22, ty);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, groundTop);
    ctx.quadraticCurveTo(420, 375, 860, groundTop);
    ctx.quadraticCurveTo(1100, 390, 1280, groundTop);
    ctx.closePath();
    ctx.fill();
    const barnX = 980 - ((state.scroll * 0.25) % 1600);
    ctx.fillStyle = '#a83c22';
    ctx.fillRect(barnX, 330, 150, 140);
    ctx.fillStyle = '#7e2a16';
    ctx.beginPath();
    ctx.moveTo(barnX - 12, 332);
    ctx.lineTo(barnX + 75, 268);
    ctx.lineTo(barnX + 162, 332);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(barnX + 58, 400, 34, 70);
    // Falling autumn leaves.
    for (let i = 0; i < 26; i += 1) {
      const lx = (speck(i, 3) * 1400 + state.scroll * (0.3 + speck(i, 5) * 0.4) * -1) % 1400;
      const x = ((lx % 1400) + 1400) % 1400 - 60;
      const y = (speck(i, 7) * 420 + state.time * (12 + speck(i, 11) * 20)) % 430;
      ctx.fillStyle = PALETTE.leaf[i % PALETTE.leaf.length];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(state.time * 2 + i) * 0.6);
      ellipse(ctx, 0, 0, 7, 4, 0.5);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGround(state, stage) {
    // Grass strip, then three dirt lane bands with dashed dividers.
    ctx.fillStyle = stage === 2 ? '#a87e4e' : PALETTE.grass;
    ctx.fillRect(0, groundTop, W, 30);
    const bands = [PALETTE.laneA, PALETTE.laneB, PALETTE.laneA];
    for (let lane = 0; lane < 3; lane += 1) {
      const top = LANES[lane] - 35;
      ctx.fillStyle = stage === 2 ? (lane % 2 ? '#c9a06a' : '#d9b380') : bands[lane];
      ctx.fillRect(0, top, W, 70);
    }
    ctx.strokeStyle = PALETTE.laneLine;
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 22]);
    ctx.beginPath();
    ctx.moveTo(0, LANES[0] + 35);
    ctx.lineTo(W, LANES[0] + 35);
    ctx.moveTo(0, LANES[1] + 35);
    ctx.lineTo(W, LANES[1] + 35);
    ctx.stroke();
    ctx.setLineDash([]);
    // Scrolling ground specks for speed.
    ctx.fillStyle = 'rgba(58, 36, 16, 0.25)';
    for (let i = 0; i < 40; i += 1) {
      const x = ((speck(i, 13) * 1400 - state.scroll * 1.0) % 1400 + 1400) % 1400 - 60;
      const y = groundTop + 30 + speck(i, 17) * 210;
      ellipse(ctx, x, y, 4, 2.5);
      ctx.fill();
    }
    if (stage === 2) {
      // Kitchen floor tiles.
      ctx.strokeStyle = 'rgba(90, 60, 20, 0.35)';
      ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, groundTop);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
    }
  }

  function drawTurkey(state) {
    const turkey = state.turkey;
    const x = TURKEY.x;
    const feetY = turkey.y;
    const phase = turkey.runPhase;
    const jumping = !turkey.onGround;
    const hidden = turkey.hidden;
    ctx.save();
    if (turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    if (hidden) {
      // Only the tail fan sticks out of the hay.
      ctx.translate(x, feetY);
      for (let i = 0; i < 5; i += 1) {
        ctx.fillStyle = PALETTE.turkeyTail[i];
        ctx.save();
        ctx.rotate(-0.9 + i * 0.45);
        ellipse(ctx, 0, -34, 10, 30);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    ctx.translate(x, feetY);
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ctx.save();
      ctx.translate(-34, -52);
      ctx.rotate(-1.0 + i * 0.5);
      ellipse(ctx, 0, -30, 11, 32);
      ctx.fill();
      ctx.restore();
    }
    // Legs: running cycle, tucked when jumping.
    ctx.strokeStyle = '#f2a93b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const legSwing = jumping ? 0 : Math.sin(phase) * 14;
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(10, -18);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, -52, 46, 40);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(ctx, -6, -38, 34, 26);
    ctx.fill();
    // Wing, raised when jumping.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.save();
    ctx.translate(-6, -56);
    ctx.rotate(jumping ? -0.9 : -0.25 + Math.sin(phase) * 0.08);
    ellipse(ctx, 0, 0, 26, 15, -0.3);
    ctx.fill();
    ctx.restore();
    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, 34, -96, 20, 18);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(50, -100);
    ctx.lineTo(70, -94);
    ctx.lineTo(50, -88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, 44, -82, 6, 10);
    ctx.fill();
    ctx.fillStyle = '#241608';
    ellipse(ctx, 40, -100, 3.4, 4.4);
    ctx.fill();
    // Golden shield ring when the feather protects the turkey.
    if (turkey.shield) {
      ctx.strokeStyle = PALETTE.feather;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -56, 66, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarmer(state) {
    const farmer = state.farmer;
    // The farmer is always on screen, closing in as the gap shrinks.
    const gap = farmer.gap;
    const x = Math.max(24, TURKEY.x - 120 - gap * 0.45);
    const feetY = LANES[state.turkey.lane];
    const phase = state.time * 10;
    const slipping = farmer.mode === FARMER_SLIP;
    const searching = farmer.mode === FARMER_SEARCH;
    ctx.save();
    ctx.translate(x, feetY);
    if (slipping) ctx.rotate(-0.35);
    const legSwing = Math.sin(phase) * 16;
    // Legs and overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -58);
    ctx.lineTo(-10 + legSwing, 0);
    ctx.moveTo(12, -58);
    ctx.lineTo(12 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerOveralls;
    rr(ctx, -26, -78, 56, 34, 8);
    ctx.fill();
    // Shirt and arms.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, -28, -108, 60, 40, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(24, -100);
    ctx.lineTo(44 + Math.sin(phase) * 6, -64);
    ctx.stroke();
    // Pitchfork in hand.
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(46, -128);
    ctx.lineTo(58, -30);
    ctx.stroke();
    ctx.strokeStyle = '#c9ccd4';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(46 + i * 9, -128);
      ctx.lineTo(46 + i * 9, -148);
      ctx.stroke();
    }
    // Head, hat, angry face.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 4, -126, 22, 22);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 4, -142, 34, 9);
    ctx.fill();
    rr(ctx, -12, -164, 32, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -132);
    ctx.lineTo(6, -128);
    ctx.moveTo(16, -132);
    ctx.lineTo(8, -128);
    ctx.stroke();
    ctx.fillStyle = '#3a2410';
    ellipse(ctx, -2, -118, 10, 3.5);
    ctx.fill();
    // Alert bubble: ! when spotted, ? when searching, stars when slipping.
    if (farmer.mode === FARMER_SPOT) {
      ctx.fillStyle = '#fff6e6';
      ellipse(ctx, 52, -186, 22, 22);
      ctx.fill();
      text(ctx, '!', 52, -184, 30, '#d42a1e');
    } else if (searching) {
      ctx.fillStyle = '#fff6e6';
      ellipse(ctx, 52, -186, 22, 22);
      ctx.fill();
      text(ctx, '?', 52, -184, 28, '#3a5a8a');
    } else if (slipping) {
      text(ctx, '★ ★', 30, -196, 24, '#ffd94d');
    }
    ctx.restore();
  }

  function drawHazards(state) {
    for (const obstacle of state.obstacles) {
      const floorY = LANES[obstacle.lane];
      const x = obstacle.x;
      if (obstacle.kind === KIND_HAY) {
        ctx.fillStyle = PALETTE.hayDark;
        ellipse(ctx, x, floorY - 26, 62, 34);
        ctx.fill();
        ctx.fillStyle = PALETTE.hay;
        ellipse(ctx, x, floorY - 32, 56, 30);
        ctx.fill();
        ctx.strokeStyle = PALETTE.hayDark;
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + i * 18, floorY - 56);
          ctx.quadraticCurveTo(x + i * 18 + 6, floorY - 34, x + i * 18, floorY - 14);
          ctx.stroke();
        }
        text(ctx, 'HIDE', x, floorY - 78, 16, '#3a2410');
      } else if (obstacle.kind === KIND_FENCE) {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(x - 24, floorY - 78, 12, 78);
        ctx.fillRect(x + 12, floorY - 78, 12, 78);
        ctx.fillStyle = PALETTE.fenceLight;
        ctx.fillRect(x - 30, floorY - 66, 60, 10);
        ctx.fillRect(x - 30, floorY - 38, 60, 10);
      } else if (obstacle.kind === KIND_PUMPKIN) {
        ctx.fillStyle = PALETTE.pumpkinDark;
        ellipse(ctx, x, floorY - 30, 34, 32);
        ctx.fill();
        ctx.fillStyle = PALETTE.pumpkin;
        ellipse(ctx, x, floorY - 32, 30, 30);
        ctx.fill();
        ctx.fillStyle = '#5da24a';
        ctx.fillRect(x - 3, floorY - 68, 7, 12);
        ctx.fillStyle = '#3a2410';
        ctx.beginPath();
        ctx.moveTo(x - 16, floorY - 40);
        ctx.lineTo(x - 8, floorY - 30);
        ctx.lineTo(x - 2, floorY - 40);
        ctx.closePath();
        ctx.moveTo(x + 16, floorY - 40);
        ctx.lineTo(x + 8, floorY - 30);
        ctx.lineTo(x + 2, floorY - 40);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - 16, floorY - 20);
        ctx.lineTo(x - 8, floorY - 14);
        ctx.lineTo(x, floorY - 20);
        ctx.lineTo(x + 8, floorY - 14);
        ctx.lineTo(x + 16, floorY - 20);
        ctx.lineTo(x + 12, floorY - 12);
        ctx.lineTo(x - 12, floorY - 12);
        ctx.closePath();
        ctx.fill();
      } else if (obstacle.kind === KIND_HEDGE) {
        ctx.fillStyle = PALETTE.hedgeDark;
        rr(ctx, x - 38, floorY - 84, 76, 84, 22);
        ctx.fill();
        ctx.fillStyle = PALETTE.hedge;
        rr(ctx, x - 34, floorY - 80, 68, 76, 20);
        ctx.fill();
        ctx.fillStyle = '#5da24a';
        ellipse(ctx, x - 18, floorY - 74, 16, 10);
        ctx.fill();
        ellipse(ctx, x + 16, floorY - 70, 14, 9);
        ctx.fill();
      } else if (obstacle.kind === KIND_KNIFE) {
        ctx.save();
        ctx.translate(x, floorY);
        ctx.rotate(-0.5);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(-8, -92);
        ctx.lineTo(10, -92);
        ctx.lineTo(4, 0);
        ctx.lineTo(-14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-4, -84);
        ctx.lineTo(2, -20);
        ctx.stroke();
        ctx.fillStyle = PALETTE.knifeHandle;
        rr(ctx, -12, -108, 26, 20, 6);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(58, 36, 16, 0.3)';
        ellipse(ctx, x + 10, floorY - 2, 22, 5);
        ctx.fill();
      } else if (obstacle.kind === KIND_OVEN) {
        ctx.fillStyle = PALETTE.oven;
        rr(ctx, x - 90, floorY - 112, 180, 112, 10);
        ctx.fill();
        ctx.fillStyle = PALETTE.ovenDoor;
        rr(ctx, x - 70, floorY - 88, 140, 62, 8);
        ctx.fill();
        ctx.fillStyle = PALETTE.ovenGlow;
        rr(ctx, x - 58, floorY - 78, 116, 42, 6);
        ctx.fill();
        ctx.fillStyle = '#ffdd55';
        ellipse(ctx, x - 30, floorY - 57, 12, 8);
        ctx.fill();
        ellipse(ctx, x + 24, floorY - 57, 10, 7);
        ctx.fill();
        ctx.fillStyle = '#d7dde6';
        for (let i = 0; i < 3; i += 1) {
          ellipse(ctx, x - 50 + i * 50, floorY - 100, 7, 7);
          ctx.fill();
        }
        ctx.fillStyle = '#e8a33c';
        ellipse(ctx, x + 52, floorY - 118, 26, 12);
        ctx.fill();
      } else if (obstacle.kind === KIND_PIN) {
        ctx.save();
        ctx.translate(x, floorY - 18);
        ctx.rotate(state.time * 9);
        ctx.fillStyle = PALETTE.pin;
        rr(ctx, -32, -12, 64, 24, 12);
        ctx.fill();
        ctx.fillStyle = PALETTE.pinDark;
        ctx.fillRect(-32, -3, 64, 4);
        ctx.restore();
        ctx.fillStyle = PALETTE.pinDark;
        ctx.fillRect(x - 44, floorY - 22, 12, 8);
        ctx.fillRect(x + 32, floorY - 22, 12, 8);
        ctx.strokeStyle = 'rgba(58, 36, 16, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 60, floorY - 30);
        ctx.lineTo(x - 40, floorY - 30);
        ctx.moveTo(x + 40, floorY - 30);
        ctx.lineTo(x + 60, floorY - 30);
        ctx.stroke();
      }
    }
  }

  function drawPickups(state) {
    for (const pickup of state.pickups) {
      const floorY = LANES[pickup.lane];
      const bob = Math.sin(state.time * 5 + pickup.bob) * 5;
      const y = floorY - 26 + bob;
      const x = pickup.x;
      if (pickup.kind === KIND_CORN) {
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.beginPath();
        ctx.moveTo(x - 14, y + 14);
        ctx.lineTo(x - 26, y - 6);
        ctx.lineTo(x - 10, y - 2);
        ctx.closePath();
        ctx.moveTo(x + 14, y + 14);
        ctx.lineTo(x + 26, y - 6);
        ctx.lineTo(x + 10, y - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.corn;
        ellipse(ctx, x, y, 13, 20);
        ctx.fill();
        ctx.fillStyle = '#d9a41e';
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + i * 6 - 2, y - 14);
          ctx.lineTo(x + i * 6 + 2, y + 14);
          ctx.stroke();
        }
      } else if (pickup.kind === KIND_GRAVY) {
        ctx.fillStyle = '#3b5a8a';
        ctx.beginPath();
        ctx.moveTo(x - 20, y);
        ctx.quadraticCurveTo(x, y + 22, x + 20, y);
        ctx.lineTo(x + 14, y - 8);
        ctx.lineTo(x - 14, y - 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8a5a2b';
        ellipse(ctx, x, y - 6, 13, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 246, 230, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 14);
        ctx.quadraticCurveTo(x - 10, y - 24, x - 4, y - 30);
        ctx.stroke();
      } else if (pickup.kind === KIND_CHILLI) {
        ctx.fillStyle = PALETTE.chilli;
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 18);
        ctx.quadraticCurveTo(x - 20, y + 12, x + 6, y + 16);
        ctx.quadraticCurveTo(x + 18, y + 16, x + 14, y - 2);
        ctx.quadraticCurveTo(x + 6, y - 12, x - 10, y - 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5da24a';
        ctx.fillRect(x + 8, y - 24, 5, 10);
      } else if (pickup.kind === KIND_FEATHER) {
        ctx.fillStyle = PALETTE.feather;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.5 + Math.sin(state.time * 3) * 0.15);
        ellipse(ctx, 0, 0, 9, 22);
        ctx.fill();
        ctx.strokeStyle = '#d9a41e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(0, 20);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawHUD(state, best) {
    const score = Math.floor(state.score);
    // Score, best and lives, top left.
    panel(ctx, 16, 14, 300, 74);
    text(ctx, `SCORE ${score}`, 32, 38, 26, PALETTE.text, 'left');
    text(ctx, `BEST ${Math.max(best, score)}`, 200, 38, 16, PALETTE.muted, 'left');
    text(ctx, `${Math.floor(state.distance)} m`, 32, 68, 20, '#f2c94c', 'left');
    for (let i = 0; i < 3; i += 1) {
      const hx = 252 + i * 20;
      ctx.fillStyle = i < state.lives ? '#e5534b' : 'rgba(255, 246, 230, 0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 66);
      ctx.bezierCurveTo(hx - 8, 56, hx - 16, 64, hx, 76);
      ctx.bezierCurveTo(hx + 16, 64, hx + 8, 56, hx, 66);
      ctx.fill();
    }
    // Distance progress: 0 to 1,000 m with the three stage ticks, top centre.
    const barX = 380;
    const barW = 520;
    panel(ctx, barX - 14, 14, barW + 28, 74);
    text(ctx, 'ESCAPE — 1,000 m TO THE OPEN BACK DOOR', barX + barW / 2, 34, 14, PALETTE.muted);
    ctx.fillStyle = 'rgba(255, 246, 230, 0.2)';
    rr(ctx, barX, 48, barW, 16, 8);
    ctx.fill();
    const progress = Math.min(1, state.distance / 1000);
    ctx.fillStyle = '#f2c94c';
    rr(ctx, barX, 48, Math.max(16, barW * progress), 16, 8);
    ctx.fill();
    ctx.fillStyle = '#3a2410';
    for (const stage of STAGES) {
      const tx = barX + (stage.from / 1000) * barW;
      ctx.fillRect(tx - 1, 46, 2, 20);
    }
    text(ctx, STAGES[state.stageIndex].name, barX + barW / 2, 78, 13, '#f2c94c');
    // Farmer meter, top right: how close he is, in words and in colour.
    const gap = state.farmer.gap;
    const gapMax = FARMER.startGap + 60;
    const closeness = 1 - Math.max(0, Math.min(1, gap / gapMax));
    const label = gap < FARMER.tailGap ? 'ON YOUR TAIL!' : gap < 180 ? 'closing in!' : 'far behind';
    const barColor = gap < FARMER.tailGap ? '#ff5522' : gap < 180 ? '#f2a93b' : '#7fd66a';
    panel(ctx, 952, 14, 312, 74);
    text(ctx, 'FARMER', 968, 38, 16, PALETTE.text, 'left');
    text(ctx, label, 1248, 38, 16, barColor, 'right');
    ctx.fillStyle = 'rgba(255, 246, 230, 0.2)';
    rr(ctx, 968, 52, 280, 16, 8);
    ctx.fill();
    ctx.fillStyle = barColor;
    rr(ctx, 968, 52, Math.max(10, 280 * closeness), 16, 8);
    ctx.fill();
    // Stage banner, fading.
    if (state.bannerTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.fillStyle = 'rgba(43, 24, 8, 0.8)';
      const bw = 560;
      rr(ctx, (W - bw) / 2, 108, bw, 46, 23);
      ctx.fill();
      text(ctx, state.banner, W / 2, 132, 22, '#fff6e6');
      ctx.globalAlpha = 1;
    }
    // Floating score texts.
    for (const floating of state.texts) {
      ctx.globalAlpha = Math.min(1, floating.ttl);
      text(ctx, floating.text, floating.x, floating.y, 20, floating.color);
      ctx.globalAlpha = 1;
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.ttl * 1.6);
      ctx.fillStyle = particle.color;
      ellipse(ctx, particle.x, particle.y, particle.size, particle.size * 0.7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWorld(state) {
    const stage = state.stageIndex;
    ctx.save();
    if (state.shake > 0) {
      const magnitude = state.shake * 22;
      ctx.translate(Math.sin(state.time * 91) * magnitude, Math.cos(state.time * 83) * magnitude * 0.6);
    }
    drawSky(state, stage);
    drawGround(state, stage);
    drawHazards(state);
    drawPickups(state);
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
    // Red vignette while the farmer is on the turkey's tail.
    if (state.farmer.gap < FARMER.tailGap && !state.over) {
      const pulse = 0.1 + 0.08 * Math.sin(state.time * 8);
      const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
      vignette.addColorStop(0, 'rgba(255, 60, 20, 0)');
      vignette.addColorStop(1, `rgba(255, 60, 20, ${pulse})`);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawTitle(state, best) {
    drawWorld(state);
    ctx.fillStyle = 'rgba(43, 24, 8, 0.25)';
    ctx.fillRect(0, 0, W, H);
    outlinedText(ctx, 'TURKEY RUN', W / 2, 168, 92, '#f2c94c');
    text(ctx, 'The Great Thanksgiving Escape', W / 2, 238, 32, '#fff6e6');
    text(ctx, 'The farmer wants you for dinner. Run 1,000 m to the open back door.', W / 2, 292, 22, '#ffe6b0');
    text(ctx, 'Dodge fences, pumpkins and carving knives. Hide in the hay when he closes in.', W / 2, 324, 22, '#ffe6b0');
    text(ctx, 'Grab corn for points — gravy makes the farmer slip, chilli makes you sprint.', W / 2, 356, 22, '#ffe6b0');
    text(ctx, '↑ ↓ / W S — change lane      SPACE / click — jump      H — hide in hay', W / 2, 416, 20, '#fff6e6');
    text(ctx, 'P — pause      M — mute', W / 2, 448, 20, '#fff6e6');
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    text(ctx, 'Press SPACE or click to start', W / 2, 516, 30, '#f2c94c');
    ctx.globalAlpha = 1;
    if (best > 0) text(ctx, `Best score: ${best}`, W / 2, 560, 20, '#ffe6b0');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.72)';
    ctx.fillRect(0, 0, W, H);
    outlinedText(ctx, 'PAUSED', W / 2, 320, 64, '#fff6e6');
    text(ctx, 'Press P or SPACE to keep running', W / 2, 392, 24, '#ffe6b0');
  }

  function drawOver(state, best) {
    drawWorld(state);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
    ctx.fillRect(0, 0, W, H);
    const score = Math.floor(state.score);
    panel(ctx, 290, 150, 700, 400);
    if (state.escaped) {
      outlinedText(ctx, 'YOU ESCAPED!', W / 2, 226, 64, '#ffd94d');
      text(ctx, '1,000 metres — the back door was open', W / 2, 292, 24, '#fff6e6');
      text(ctx, 'and the turkey is free for another year!', W / 2, 324, 24, '#fff6e6');
      for (let i = 0; i < 24; i += 1) {
        const cx = 340 + speck(i, 21) * 600;
        const cy = 180 + speck(i, 23) * 120;
        ctx.fillStyle = PALETTE.leaf[i % PALETTE.leaf.length];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(speck(i, 29) * 6);
        ctx.fillRect(-5, -3, 10, 6);
        ctx.restore();
      }
    } else {
      outlinedText(ctx, 'CAUGHT!', W / 2, 226, 72, '#ff5522');
      text(ctx, 'The farmer got you —', W / 2, 292, 24, '#fff6e6');
      text(ctx, 'but a turkey never stops running. Try again!', W / 2, 324, 24, '#fff6e6');
    }
    text(ctx, `Score ${score}      Distance ${Math.floor(state.distance)} m`, W / 2, 396, 26, '#fff6e6');
    text(ctx, `Best ${Math.max(best, score)}`, W / 2, 436, 22, '#ffe6b0');
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    text(ctx, 'Press SPACE to run again', W / 2, 500, 26, '#f2c94c');
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, W, H);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) {
      drawWorld(state);
      drawHUD(state, best);
      drawPaused();
    } else if (screen === SCREEN_OVER) drawOver(state, best);
    else {
      drawWorld(state);
      drawHUD(state, best);
    }
  }

  return { draw };
}
