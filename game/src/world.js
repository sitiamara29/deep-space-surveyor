// Simulation state and procedural generation for Aether Survey.
import { MAP, SHIP, PLANET_TYPES } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SURVEY = 1;
export const EVENT_EMPTY_FUEL = 2;
export const EVENT_OVER = 4;

const STAR_NAMES_A = ['Kepler', 'Cygni', 'Helios', 'Vesper', 'Astra', 'Sirius', 'Orion', 'Nemesis', 'Proxima', 'Epsilon', 'Vela', 'Tauri', 'Zeta', 'Mira', 'Atlas'];
const STAR_NAMES_B = ['Prime', 'Major', 'Secundus', 'Nebula', 'Reach', 'Nexus', 'Point', 'Sanctuary', 'Depot', 'Station', 'Verge', 'Void', 'Outpost', 'Haven', 'Terminus'];

export function createWorld(rng) {
  let state = {};

  function generatePlanets() {
    const planets = [];
    const count = 38;
    const minDistance = 240;

    let attempts = 0;
    while (planets.length < count && attempts < 2000) {
      attempts++;
      const x = rng.range(250, MAP.width - 250);
      const y = rng.range(250, MAP.height - 250);

      // Distance from spawn point (center)
      const distToSpawn = Math.hypot(x - MAP.width / 2, y - MAP.height / 2);
      if (distToSpawn < 300 && planets.length > 0) continue;

      let tooClose = false;
      for (let i = 0; i < planets.length; i++) {
        if (Math.hypot(x - planets[i].x, y - planets[i].y) < minDistance) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const typeDef = rng.choice(PLANET_TYPES);
      const radius = typeDef.type === 'Gas Giant' ? rng.range(42, 60) : (typeDef.type === 'Derelict Ship' ? rng.range(22, 28) : rng.range(25, 40));
      const minerals = rng.int(typeDef.minMinerals, typeDef.maxMinerals);
      // Chance of finding extra fuel cells at sites (higher at derelicts)
      const hasFuel = typeDef.type === 'Derelict Ship' ? (rng.next() < 0.9) : (rng.next() < 0.45);
      const fuelAmount = hasFuel ? rng.int(15, 35) : 0;

      const nameA = rng.choice(STAR_NAMES_A);
      const nameB = rng.choice(STAR_NAMES_B);
      const num = rng.int(1, 99);
      const name = `${nameA}-${nameB} ${num}`;

      planets.push({
        id: planets.length + 1,
        name,
        type: typeDef.type,
        color: typeDef.color,
        hasRing: typeDef.ring,
        ringTilt: rng.range(-0.5, 0.5),
        radius,
        x,
        y,
        minerals,
        fuel: fuelAmount,
        desc: typeDef.desc,
        surveyed: false,
        pulseOffset: rng.range(0, Math.PI * 2)
      });
    }

    return planets;
  }

  function generateStars() {
    const stars = [];
    const starCount = 450;
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: rng.range(0, MAP.width),
        y: rng.range(0, MAP.height),
        size: rng.range(0.8, 2.4),
        brightness: rng.range(0.3, 1),
        twinkleRate: rng.range(1.5, 4),
        twinklePhase: rng.range(0, Math.PI * 2)
      });
    }
    return stars;
  }

  function generateNebulae() {
    const nebulae = [];
    const count = 16;
    const colors = ['rgba(74, 144, 226, 0.08)', 'rgba(155, 89, 182, 0.08)', 'rgba(46, 204, 113, 0.06)', 'rgba(231, 76, 60, 0.07)'];
    for (let i = 0; i < count; i++) {
      nebulae.push({
        x: rng.range(200, MAP.width - 200),
        y: rng.range(200, MAP.height - 200),
        radius: rng.range(280, 550),
        color: rng.choice(colors)
      });
    }
    return nebulae;
  }

  function reset() {
    state = {
      time: 0,
      player: {
        x: MAP.width / 2,
        y: MAP.height / 2,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        fuel: SHIP.maxFuel,
        thrusting: false,
        scanning: false,
        scanProgress: 0,
        targetPlanet: null
      },
      stars: generateStars(),
      nebulae: generateNebulae(),
      planets: generatePlanets(),
      minerals: 0,
      surveyCount: 0,
      log: [],
      particles: [],
      floatingTexts: []
    };
  }

  function addParticle(x, y, vx, vy, color, life, size) {
    state.particles.push({ x, y, vx, vy, color, life, maxLife: life, size });
  }

  function addFloatingText(x, y, text, color) {
    state.floatingTexts.push({ x, y, text, color, life: 1.8, maxLife: 1.8 });
  }

  function step(dt, input) {
    state.time += dt;
    let events = EVENT_NONE;
    const player = state.player;

    // Handle ship steering and thrust
    if (player.fuel > 0) {
      if (input.left) player.angle -= SHIP.rotationSpeed * dt;
      if (input.right) player.angle += SHIP.rotationSpeed * dt;

      if (input.thrust) {
        player.thrusting = true;
        const ax = Math.cos(player.angle) * SHIP.thrust;
        const ay = Math.sin(player.angle) * SHIP.thrust;
        player.vx += ax * dt;
        player.vy += ay * dt;

        player.fuel = Math.max(0, player.fuel - SHIP.fuelBurnRate * dt);
        if (player.fuel === 0) events |= EVENT_EMPTY_FUEL;

        // Thrust particle exhaust
        const exhaustAngle = player.angle + Math.PI + (rng.next() - 0.5) * 0.4;
        const speed = rng.range(40, 90);
        addParticle(
          player.x - Math.cos(player.angle) * SHIP.radius * 0.9,
          player.y - Math.sin(player.angle) * SHIP.radius * 0.9,
          player.vx * 0.3 + Math.cos(exhaustAngle) * speed,
          player.vy * 0.3 + Math.sin(exhaustAngle) * speed,
          rng.next() > 0.4 ? '#4df0ff' : '#ffffff',
          rng.range(0.2, 0.45),
          rng.range(1.5, 3.2)
        );
      } else {
        player.thrusting = false;
      }
    } else {
      player.thrusting = false;
    }

    // Apply inertia and boundaries
    player.vx *= Math.pow(SHIP.friction, dt * 60);
    player.vy *= Math.pow(SHIP.friction, dt * 60);

    const speed = Math.hypot(player.vx, player.vy);
    if (speed > SHIP.maxSpeed) {
      player.vx = (player.vx / speed) * SHIP.maxSpeed;
      player.vy = (player.vy / speed) * SHIP.maxSpeed;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Map bounds clamp
    if (player.x < SHIP.radius) { player.x = SHIP.radius; player.vx = -player.vx * 0.5; }
    if (player.x > MAP.width - SHIP.radius) { player.x = MAP.width - SHIP.radius; player.vx = -player.vx * 0.5; }
    if (player.y < SHIP.radius) { player.y = SHIP.radius; player.vy = -player.vy * 0.5; }
    if (player.y > MAP.height - SHIP.radius) { player.y = MAP.height - SHIP.radius; player.vy = -player.vy * 0.5; }

    // Proximity check for planets / derelict sites
    let nearbyPlanet = null;
    let closestDist = Infinity;
    for (let i = 0; i < state.planets.length; i++) {
      const p = state.planets[i];
      const dist = Math.hypot(player.x - p.x, player.y - p.y);
      const effectiveRange = p.radius + SHIP.scanRange;
      if (dist < effectiveRange && dist < closestDist) {
        closestDist = dist;
        nearbyPlanet = p;
      }
    }

    player.targetPlanet = nearbyPlanet;

    // Scanning / Landing interaction
    if (nearbyPlanet && !nearbyPlanet.surveyed && input.scan) {
      player.scanning = true;
      player.scanProgress += dt / SHIP.scanHoldTime;

      // Scanning sparkle particles
      if (rng.next() < 0.6) {
        const pAngle = rng.range(0, Math.PI * 2);
        const pDist = nearbyPlanet.radius + rng.range(5, 35);
        addParticle(
          nearbyPlanet.x + Math.cos(pAngle) * pDist,
          nearbyPlanet.y + Math.sin(pAngle) * pDist,
          rng.range(-15, 15),
          rng.range(-15, 15),
          '#6ee7b7',
          rng.range(0.3, 0.6),
          rng.range(2, 4)
        );
      }

      if (player.scanProgress >= 1) {
        // Complete survey
        nearbyPlanet.surveyed = true;
        player.scanProgress = 0;
        state.surveyCount++;
        state.minerals += nearbyPlanet.minerals;
        if (nearbyPlanet.fuel > 0) {
          player.fuel = Math.min(SHIP.maxFuel, player.fuel + nearbyPlanet.fuel);
        }

        // Add to ship log
        const findings = `${nearbyPlanet.minerals} minerals${nearbyPlanet.fuel > 0 ? ` + ${nearbyPlanet.fuel} fuel` : ''}`;
        state.log.unshift({
          name: nearbyPlanet.name,
          type: nearbyPlanet.type,
          findings,
          desc: nearbyPlanet.desc,
          time: Math.floor(state.time)
        });
        if (state.log.length > 8) state.log.pop();

        addFloatingText(nearbyPlanet.x, nearbyPlanet.y - nearbyPlanet.radius - 20, `+${nearbyPlanet.minerals} Minerals`, '#4ade80');
        if (nearbyPlanet.fuel > 0) {
          addFloatingText(nearbyPlanet.x, nearbyPlanet.y - nearbyPlanet.radius - 40, `+${nearbyPlanet.fuel} Fuel Refill`, '#38bdf8');
        }

        events |= EVENT_SURVEY;
      }
    } else {
      player.scanning = false;
      player.scanProgress = Math.max(0, player.scanProgress - dt * 2);
    }

    // Check game over condition: fuel empty and ship came to a near halt
    if (player.fuel <= 0 && speed < 12) {
      events |= EVENT_OVER;
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      }
    }

    // Update floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 18 * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
      }
    }

    return events;
  }

  reset();

  return {
    get state() { return state; },
    reset,
    step
  };
}
