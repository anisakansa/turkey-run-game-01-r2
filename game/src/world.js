// The simulation: a turkey runs 1,000 m across three lanes while the farmer chases
// it. Obstacles scroll in from the right; the turkey changes lane, jumps the low
// ones, dodges the tall ones, and hides in the hay when the farmer closes in.
// Everything here is deterministic given the seed: the same seed always spawns the
// same farm, so the screenshot scenes are the same frame every time.

import {
  ESCAPE_DISTANCE,
  FARMER,
  LANES,
  LANE_COUNT,
  LIVES,
  PX_PER_METRE,
  SCORE,
  SPEED,
  SPAWN,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CORN = 8;
export const EVENT_HIDE = 16;
export const EVENT_STAGE = 32;
export const EVENT_SPOT = 64;
export const EVENT_POWERUP = 128;

export const KIND_FENCE = 'fence';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_HEDGE = 'hedge';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_PIN = 'pin';
export const KIND_HAY = 'hay';
export const KIND_CORN = 'corn';
export const KIND_GRAVY = 'gravy';
export const KIND_CHILLI = 'chilli';
export const KIND_FEATHER = 'feather';

/** How high the turkey must be to clear a hazard (999 = it cannot be jumped). */
const CLEAR_HEIGHT = { fence: 70, pumpkin: 999, hedge: 999, knife: 64, oven: 100, pin: 44 };
const WIDTH = { fence: 48, pumpkin: 62, hedge: 74, knife: 34, oven: 180, pin: 64, hay: 120, corn: 34, gravy: 44, chilli: 30, feather: 36 };
const HEIGHT = { fence: 78, pumpkin: 62, hedge: 84, knife: 92, oven: 112, pin: 34, hay: 72, corn: 40, gravy: 36, chilli: 40, feather: 40 };

/** What each stage throws at the turkey: [kind, weight]. */
const STAGE_TABLES = [
  [[KIND_FENCE, 4], [KIND_PUMPKIN, 3], [KIND_FENCE, 2]],
  [[KIND_KNIFE, 4], [KIND_HEDGE, 3], [KIND_PUMPKIN, 2], [KIND_FENCE, 2]],
  [[KIND_OVEN, 3], [KIND_KNIFE, 4], [KIND_PIN, 3], [KIND_PUMPKIN, 2]],
];

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_SPOT = 'spot';
export const FARMER_SLIP = 'slip';

function stageIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

function pickWeighted(random, table) {
  let total = 0;
  for (const [, weight] of table) total += weight;
  let roll = random.next() * total;
  for (const [kind, weight] of table) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return table[0][0];
}

export function createWorld(random) {
  const state = {
    time: 0,
    scroll: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    stageIndex: 0,
    banner: STAGES[0].banner,
    bannerTimer: 2.2,
    turkey: {
      lane: 1,
      laneY: LANES[1],
      y: LANES[1],
      vy: 0,
      onGround: true,
      hidden: false,
      hiddenTimer: 0,
      invulnerable: 0,
      shield: false,
      sprintTimer: 0,
      gravyTimer: 0,
      runPhase: 0,
    },
    farmer: { gap: FARMER.startGap, mode: FARMER_CHASE, spotTimer: 0, slipTimer: 0, searchTimer: 0, runPhase: 0 },
    obstacles: [],
    pickups: [],
    particles: [],
    texts: [],
    cornStreak: 0,
    over: false,
    escaped: false,
    shake: 0,
  };

  let obstacleTimer = 0.9;
  let pickupTimer = 1.2;
  let hayTimer = 6;
  let powerupTimer = 9;
  let dustTimer = 0;

  function reset() {
    state.time = 0;
    state.scroll = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stageIndex = 0;
    state.banner = STAGES[0].banner;
    state.bannerTimer = 2.2;
    state.turkey.lane = 1;
    state.turkey.laneY = LANES[1];
    state.turkey.y = LANES[1];
    state.turkey.vy = 0;
    state.turkey.onGround = true;
    state.turkey.hidden = false;
    state.turkey.hiddenTimer = 0;
    state.turkey.invulnerable = 0;
    state.turkey.shield = false;
    state.turkey.sprintTimer = 0;
    state.turkey.gravyTimer = 0;
    state.turkey.runPhase = 0;
    state.farmer.gap = FARMER.startGap;
    state.farmer.mode = FARMER_CHASE;
    state.farmer.spotTimer = 0;
    state.farmer.slipTimer = 0;
    state.farmer.searchTimer = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.texts = [];
    state.cornStreak = 0;
    state.over = false;
    state.escaped = false;
    state.shake = 0;
    obstacleTimer = 0.9;
    pickupTimer = 1.2;
    hayTimer = 6;
    powerupTimer = 9;
    dustTimer = 0;
  }

  function speed() {
    const turkey = state.turkey;
    let value = SPEED.base + SPEED.perStage * state.stageIndex;
    if (turkey.gravyTimer > 0) value += SPEED.gravyBoost;
    if (turkey.sprintTimer > 0) value += SPEED.chilliBoost;
    return value;
  }

  function addText(x, y, text, color = '#fff6e6') {
    state.texts.push({ x, y, text, color, ttl: 1.1 });
  }

  function spawnObstacle() {
    const table = STAGE_TABLES[state.stageIndex];
    const kind = pickWeighted(random, table);
    const lanes = [0, 1, 2].sort(() => random.next() - 0.5);
    const lane = lanes[0];
    state.obstacles.push({
      kind,
      lane,
      x: 1320,
      width: WIDTH[kind],
      height: HEIGHT[kind],
      passed: false,
      nearMissed: false,
    });
    // A second hazard in another lane keeps the run honest without ever walling it off.
    if (state.stageIndex > 0 && random.next() < 0.35) {
      const kind2 = pickWeighted(random, table);
      state.obstacles.push({
        kind: kind2,
        lane: lanes[1],
        x: 1320 + random.int(120, 260),
        width: WIDTH[kind2],
        height: HEIGHT[kind2],
        passed: false,
        nearMissed: false,
      });
    }
  }

  function spawnPickup(kind) {
    const lane = random.int(0, LANE_COUNT - 1);
    state.pickups.push({ kind, lane, x: 1320, width: WIDTH[kind], height: HEIGHT[kind], bob: random.next() * 6 });
  }

  function spawnHay() {
    const lane = random.int(0, LANE_COUNT - 1);
    state.obstacles.push({ kind: KIND_HAY, lane, x: 1320, width: WIDTH.hay, height: HEIGHT.hay, passed: false, nearMissed: true });
  }

  function farmerTick(dt) {
    const farmer = state.farmer;
    const turkey = state.turkey;
    if (farmer.slipTimer > 0) {
      farmer.slipTimer -= dt;
      farmer.mode = FARMER_SLIP;
      if (farmer.slipTimer <= 0) farmer.mode = FARMER_CHASE;
      return;
    }
    if (turkey.hidden) {
      farmer.mode = FARMER_SEARCH;
      farmer.gap = Math.min(FARMER.hideResetsGap, farmer.gap + 46 * dt);
      return;
    }
    if (farmer.spotTimer > 0) {
      farmer.spotTimer -= dt;
      farmer.mode = FARMER_SPOT;
      farmer.gap -= FARMER.chasePerSecond * FARMER.spotMultiplier * dt;
    } else {
      farmer.mode = FARMER_CHASE;
      farmer.gap -= (FARMER.chasePerSecond + FARMER.chasePerStage * state.stageIndex) * dt;
    }
    if (farmer.gap < FARMER.tailGap && farmer.spotTimer <= 0) {
      farmer.spotTimer = FARMER.spotSeconds;
    }
    if (farmer.gap <= FARMER.catchGap) {
      farmer.gap = FARMER.catchGap;
      state.over = true;
    }
  }

  function hitTurkey() {
    const turkey = state.turkey;
    if (turkey.invulnerable > 0 || state.over) return 0;
    if (turkey.shield) {
      turkey.shield = false;
      turkey.invulnerable = TURKEY.invulnerable;
      addText(TURKEY.x, turkey.y - 90, 'SHIELD SAVED YOU!', '#ffd94d');
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.cornStreak = 0;
    state.farmer.gap = Math.max(0, state.farmer.gap - FARMER.hitClosesGap);
    state.farmer.spotTimer = FARMER.spotSeconds;
    state.shake = 0.35;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.sprintTimer = 0;
    if (state.lives <= 0 || state.farmer.gap <= FARMER.catchGap) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, laneMove, idle) {
    state.time += dt;
    const turkey = state.turkey;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.shake > 0) state.shake -= dt;
    for (const text of state.texts) text.ttl -= dt;
    state.texts = state.texts.filter((text) => text.ttl > 0);
    for (const particle of state.particles) {
      particle.x -= particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.ttl -= dt;
    }
    state.particles = state.particles.filter((particle) => particle.ttl > 0);

    if (idle) {
      // The title screen strolls: the world scrolls, the turkey jogs in place.
      state.scroll += 60 * dt;
      turkey.runPhase += dt * 9;
      return 0;
    }
    if (state.over) return 0;

    let events = 0;
    const move = speed();
    const stepDistance = (move * dt) / PX_PER_METRE;
    state.distance += stepDistance;
    state.score += SCORE.perMetre * stepDistance;
    state.scroll += move * dt;
    turkey.runPhase += dt * (9 + state.stageIndex * 1.5);

    // Lane switching glides; jumping is simple gravity.
    const targetY = LANES[turkey.lane];
    const laneDelta = targetY - turkey.laneY;
    const laneStep = (LANES[1] - LANES[0]) * (dt / TURKEY.laneSwitchSeconds);
    turkey.laneY += Math.abs(laneDelta) <= laneStep ? laneDelta : Math.sign(laneDelta) * laneStep;
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= turkey.laneY) {
        turkey.y = turkey.laneY;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    } else {
      turkey.y = turkey.laneY;
    }
    if (turkey.hiddenTimer > 0) {
      turkey.hiddenTimer -= dt;
      if (turkey.hiddenTimer <= 0) {
        turkey.hidden = false;
        state.farmer.searchTimer = 1.2;
        addText(TURKEY.x, turkey.y - 100, 'HE WALKED RIGHT PAST!', '#7fd66a');
        events |= EVENT_HIDE;
      }
    }
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.sprintTimer > 0) turkey.sprintTimer -= dt;
    if (turkey.gravyTimer > 0) turkey.gravyTimer -= dt;

    // Dust puffs at the turkey's feet while it runs on the ground.
    dustTimer -= dt;
    if (dustTimer <= 0 && turkey.onGround && !turkey.hidden) {
      dustTimer = 0.12;
      state.particles.push({
        x: TURKEY.x - 40, y: turkey.laneY - 4, vx: 60 + random.next() * 40, vy: -20 - random.next() * 30,
        size: 5 + random.next() * 5, ttl: 0.5, color: '#d9b98a',
      });
    }

    const stageIndex = stageIndexFor(state.distance);
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      state.score += SCORE.stage;
      state.banner = STAGES[stageIndex].banner;
      state.bannerTimer = 2.4;
      events |= EVENT_STAGE;
    }

    obstacleTimer -= dt;
    if (obstacleTimer <= 0) {
      spawnObstacle();
      const interval = Math.max(
        SPAWN.minObstacleInterval,
        SPAWN.obstacleInterval * Math.pow(SPAWN.obstacleIntervalScale, state.stageIndex),
      );
      obstacleTimer = interval * (0.85 + random.next() * 0.3);
    }
    pickupTimer -= dt;
    if (pickupTimer <= 0) {
      spawnPickup(random.next() < 0.75 ? KIND_CORN : KIND_GRAVY);
      pickupTimer = SPAWN.pickupInterval * (0.8 + random.next() * 0.4);
    }
    hayTimer -= dt;
    if (hayTimer <= 0) {
      spawnHay();
      hayTimer = SPAWN.hayInterval * (0.85 + random.next() * 0.3);
    }
    powerupTimer -= dt;
    if (powerupTimer <= 0) {
      spawnPickup(random.next() < 0.5 ? KIND_CHILLI : KIND_FEATHER);
      powerupTimer = SPAWN.powerupInterval * (0.9 + random.next() * 0.3);
    }

    // Everything scrolls left; the rolling pin rolls towards the turkey on top of that.
    for (const obstacle of state.obstacles) {
      obstacle.x -= move * dt;
      if (obstacle.kind === KIND_PIN) obstacle.x -= 130 * dt;
    }
    for (const pickup of state.pickups) pickup.x -= move * dt;
    state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.width > -80);
    state.pickups = state.pickups.filter((pickup) => pickup.x + pickup.width > -80);

    // Collisions: same lane, overlapping x, and the turkey low enough to be caught.
    const turkeyLeft = TURKEY.x - TURKEY.width / 2;
    const turkeyRight = TURKEY.x + TURKEY.width / 2;
    for (const obstacle of state.obstacles) {
      const left = obstacle.x - obstacle.width / 2;
      const right = obstacle.x + obstacle.width / 2;
      const overlaps = right > turkeyLeft + 8 && left < turkeyRight - 8;
      if (!overlaps || obstacle.lane !== turkey.lane || turkey.hidden) continue;
      if (obstacle.kind === KIND_HAY) continue;
      const heightAboveGround = turkey.laneY - turkey.y;
      if (heightAboveGround >= CLEAR_HEIGHT[obstacle.kind]) continue;
      events |= hitTurkey();
      if (state.over) break;
    }

    // Near miss: a hazard sails past in the next lane, close enough to feel.
    for (const obstacle of state.obstacles) {
      if (obstacle.passed || obstacle.kind === KIND_HAY) continue;
      if (obstacle.x + obstacle.width / 2 < TURKEY.x - TURKEY.width / 2) {
        obstacle.passed = true;
        if (Math.abs(obstacle.lane - turkey.lane) === 1 && !turkey.hidden) {
          state.score += SCORE.nearMiss;
          addText(TURKEY.x + 60, turkey.y - 110, `CLOSE! +${SCORE.nearMiss}`, '#f2c94c');
        }
      }
    }

    // Pickups: corn feeds the streak, gravy trips the farmer, chilli sprints, feather shields.
    for (const pickup of state.pickups) {
      const left = pickup.x - pickup.width / 2;
      const right = pickup.x + pickup.width / 2;
      if (pickup.lane !== turkey.lane || right < turkeyLeft || left > turkeyRight) continue;
      // The pickup sits on the lane floor; a high jump sails clean over it.
      if (turkey.y <= LANES[pickup.lane] - pickup.height) continue;
      pickup.taken = true;
      if (pickup.kind === KIND_CORN) {
        state.score += SCORE.corn;
        state.cornStreak += 1;
        if (state.cornStreak > 0 && state.cornStreak % 5 === 0) {
          state.score += SCORE.cornStreakBonus;
          addText(TURKEY.x, turkey.y - 110, `CORN STREAK +${SCORE.cornStreakBonus}!`, '#f2c94c');
        }
        events |= EVENT_CORN;
      } else if (pickup.kind === KIND_GRAVY) {
        turkey.gravyTimer = SPEED.gravySeconds;
        state.farmer.gap = Math.min(FARMER.startGap + 60, state.farmer.gap + FARMER.gravySlipsGap);
        state.farmer.slipTimer = 1.1;
        addText(TURKEY.x, turkey.y - 110, 'GRAVY! THE FARMER SLIPS!', '#7fd66a');
        events |= EVENT_POWERUP;
      } else if (pickup.kind === KIND_CHILLI) {
        turkey.sprintTimer = SPEED.chilliSeconds;
        state.farmer.gap = Math.min(FARMER.startGap + 60, state.farmer.gap + FARMER.chilliPushback);
        addText(TURKEY.x, turkey.y - 110, 'CHILLI SPRINT!', '#ff7733');
        events |= EVENT_POWERUP;
      } else if (pickup.kind === KIND_FEATHER) {
        turkey.shield = true;
        addText(TURKEY.x, turkey.y - 110, 'GOLDEN FEATHER — SHIELD!', '#ffd94d');
        events |= EVENT_POWERUP;
      }
    }
    state.pickups = state.pickups.filter((pickup) => !pickup.taken);

    farmerTick(dt);
    if (state.farmer.mode === FARMER_SPOT && state.farmer.spotTimer > FARMER.spotSeconds - 0.1) events |= EVENT_SPOT;

    if (state.over) {
      state.escaped = state.distance >= ESCAPE_DISTANCE;
      return events | EVENT_OVER | (state.escaped ? EVENT_ESCAPED : 0);
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.distance = ESCAPE_DISTANCE;
      state.score += SCORE.escape;
      state.over = true;
      state.escaped = true;
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    return events;
  }

  function changeLane(direction) {
    const turkey = state.turkey;
    if (state.over || turkey.hidden) return;
    turkey.lane = Math.max(0, Math.min(LANE_COUNT - 1, turkey.lane + direction));
  }

  function jump() {
    const turkey = state.turkey;
    if (state.over || turkey.hidden || !turkey.onGround) return false;
    turkey.vy = TURKEY.jumpVelocity;
    turkey.onGround = false;
    return true;
  }

  function hide() {
    const turkey = state.turkey;
    if (state.over || turkey.hidden || !turkey.onGround) return false;
    for (const obstacle of state.obstacles) {
      if (obstacle.kind !== KIND_HAY || obstacle.lane !== turkey.lane) continue;
      const centre = obstacle.x;
      if (Math.abs(centre - TURKEY.x) < 80) {
        turkey.hidden = true;
        turkey.hiddenTimer = 1.4;
        state.score += SCORE.hide;
        return true;
      }
    }
    return false;
  }

  reset();

  return { state, step, reset, changeLane, jump, hide, speed };
}
