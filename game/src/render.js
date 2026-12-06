// Canvas renderer for Aether Survey: Deep Space Odyssey.
import { MAP, SHIP } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;
export const SCREEN_PAUSED = 3;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
  }

  window.addEventListener('resize', resize);
  resize();

  function drawStarfield(camX, camY, stars, nebulae, time) {
    ctx.fillStyle = '#06080e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Render nebulae with parallax
    for (let i = 0; i < nebulae.length; i++) {
      const n = nebulae[i];
      const px = (n.x - camX * 0.3 + MAP.width * 2) % MAP.width;
      const py = (n.y - camY * 0.3 + MAP.height * 2) % MAP.height;

      const grad = ctx.createRadialGradient(px, py, 0, px, py, n.radius);
      grad.addColorStop(0, n.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, n.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render stars with parallax and twinkle
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const px = (s.x - camX * 0.6 + MAP.width) % MAP.width;
      const py = (s.y - camY * 0.6 + MAP.height) % MAP.height;

      const twinkle = 0.6 + 0.4 * Math.sin(time * s.twinkleRate + s.twinklePhase);
      ctx.fillStyle = `rgba(255, 255, 255, ${s.brightness * twinkle})`;
      ctx.beginPath();
      ctx.arc(px, py, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlanets(camX, camY, planets, time) {
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i];
      const sx = p.x - camX;
      const sy = p.y - camY;

      // Skip offscreen planets
      if (sx < -p.radius * 2 || sx > canvas.width / (window.devicePixelRatio || 1) + p.radius * 2 ||
          sy < -p.radius * 2 || sy > canvas.height / (window.devicePixelRatio || 1) + p.radius * 2) {
        continue;
      }

      ctx.save();
      ctx.translate(sx, sy);

      // Planet glow if surveyable
      if (!p.surveyed) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + p.pulseOffset);
        ctx.strokeStyle = `rgba(78, 208, 155, ${0.3 + pulse * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 8 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Planet Body
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Atmospheric shading / crescent
      const grad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, p.radius * 0.1, 0, 0, p.radius);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
      grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.2)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.75)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Ring if applicable
      if (p.hasRing) {
        ctx.rotate(p.ringTilt);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.8, p.radius * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
        ctx.rotate(-p.ringTilt);
      }

      // Name label and status
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.surveyed ? '#94a3b8' : '#ffffff';
      ctx.fillText(p.name, 0, p.radius + 16);

      ctx.font = '9px system-ui, sans-serif';
      ctx.fillStyle = p.surveyed ? '#4ade80' : '#facc15';
      ctx.fillText(p.surveyed ? 'SURVEYED' : `${p.minerals} MIN`, 0, p.radius + 28);

      ctx.restore();
    }
  }

  function drawShip(camX, camY, player) {
    const sx = player.x - camX;
    const sy = player.y - camY;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(player.angle);

    // Ship hull
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(SHIP.radius + 4, 0);
    ctx.lineTo(-SHIP.radius, -SHIP.radius * 0.85);
    ctx.lineTo(-SHIP.radius * 0.6, 0);
    ctx.lineTo(-SHIP.radius, SHIP.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit canopy
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Thrust flame
    if (player.thrusting) {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius * 0.8, -5);
      ctx.lineTo(-SHIP.radius * 1.8 - Math.random() * 6, 0);
      ctx.lineTo(-SHIP.radius * 0.8, 5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawParticles(camX, camY, particles) {
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const sx = pt.x - camX;
      const sy = pt.y - camY;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pt.life / pt.maxLife;
      ctx.beginPath();
      ctx.arc(sx, sy, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
  }

  function drawFloatingTexts(camX, camY, texts) {
    for (let i = 0; i < texts.length; i++) {
      const ft = texts[i];
      const sx = ft.x - camX;
      const sy = ft.y - camY;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = ft.life / ft.maxLife;
      ctx.fillText(ft.text, sx, sy);
      ctx.globalAlpha = 1.0;
    }
  }

  function drawHUD(state, best) {
    const width = canvas.width / (window.devicePixelRatio || 1);
    const height = canvas.height / (window.devicePixelRatio || 1);

    // Top Header Bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, width, 52);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 52);
    ctx.lineTo(width, 52);
    ctx.stroke();

    // Resources & Stats display
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';

    // Fuel Bar
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('FUEL:', 20, 31);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(70, 18, 140, 16);
    const fuelPct = Math.max(0, state.player.fuel / SHIP.maxFuel);
    ctx.fillStyle = fuelPct > 0.25 ? '#38bdf8' : '#f43f5e';
    ctx.fillRect(70, 18, 140 * fuelPct, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${Math.ceil(state.player.fuel)}%`, 130, 30);

    // Minerals / Survey Stats
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`MINERALS: ${state.minerals}`, 235, 31);

    ctx.fillStyle = '#c084fc';
    ctx.fillText(`SURVEYED: ${state.surveyCount} / ${state.planets.length}`, 395, 31);

    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`BEST SURVEYS: ${Math.max(best, state.surveyCount)}`, 580, 31);

    // Target Planet Proximity Prompt & Scan Ring
    const target = state.player.targetPlanet;
    if (target && !target.surveyed) {
      const sx = target.x - (state.player.x - width / 2);
      const sy = target.y - (state.player.y - height / 2);

      // Scan progress arc
      if (state.player.scanning) {
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy, target.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.player.scanProgress);
        ctx.stroke();

        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`SCANNING... ${Math.round(state.player.scanProgress * 100)}%`, sx, sy - target.radius - 22);
      } else {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`[E] or [HOLD] TO SURVEY: ${target.name}`, sx, sy - target.radius - 22);
      }
    }

    // Ship's Log Panel (Bottom Right)
    const logWidth = 320;
    const logHeight = 220;
    const logX = width - logWidth - 20;
    const logY = height - logHeight - 20;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(logX, logY, logWidth, logHeight, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SHIP\'S EXPEDITION LOG', logX + 15, logY + 24);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    ctx.moveTo(logX + 15, logY + 34);
    ctx.lineTo(logX + logWidth - 15, logY + 34);
    ctx.stroke();

    let entryY = logY + 54;
    if (state.log.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('No planets or derelicts surveyed yet.', logX + 15, entryY);
      ctx.fillText('Fly near sites and press E / Click to survey.', logX + 15, entryY + 18);
    } else {
      for (let i = 0; i < state.log.length; i++) {
        const item = state.log[i];
        if (entryY > logY + logHeight - 20) break;
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText(`${item.name} (${item.type})`, logX + 15, entryY);

        ctx.fillStyle = '#4ade80';
        ctx.font = '10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(item.findings, logX + logWidth - 15, entryY);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px system-ui, sans-serif';
        ctx.fillText(item.desc, logX + 15, entryY + 13);

        entryY += 28;
      }
    }

    // Radar / Minimap (Bottom Left)
    const mapW = 140;
    const mapH = 140;
    const mapX = 20;
    const mapY = height - mapH - 20;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mapX, mapY, mapW, mapH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('SECTOR RADAR', mapX + 12, mapY + 18);

    const scaleX = (mapW - 24) / MAP.width;
    const scaleY = (mapH - 28) / MAP.height;

    // Draw planets on radar
    for (let i = 0; i < state.planets.length; i++) {
      const p = state.planets[i];
      const rx = mapX + 12 + p.x * scaleX;
      const ry = mapY + 22 + p.y * scaleY;
      ctx.fillStyle = p.surveyed ? '#4ade80' : p.color;
      ctx.beginPath();
      ctx.arc(rx, ry, p.surveyed ? 2 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw player on radar
    const prx = mapX + 12 + state.player.x * scaleX;
    const pry = mapY + 22 + state.player.y * scaleY;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(prx, pry, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTitleScreen() {
    const width = canvas.width / (window.devicePixelRatio || 1);
    const height = canvas.height / (window.devicePixelRatio || 1);

    ctx.fillStyle = 'rgba(6, 8, 14, 0.82)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2 - 40);

    ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('AETHER SURVEY', 0, -40);

    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('DEEP SPACE ODYSSEY', 0, -10);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '14px system-ui, sans-serif';
    const instructions = [
      'Pilot your deep-space survey ship across a procedurally generated star map.',
      'Steer with Arrow Keys or A/D. Apply Thrusters with Up Arrow or Space.',
      'Fly close to planets and derelict sites, then Hold [E] or Click to Survey.',
      'Gather rare minerals and fuel refills before your reactor runs dry.',
      '',
      'Press Space, Enter, or Click to Begin Expedition'
    ];

    let y = 35;
    for (let i = 0; i < instructions.length; i++) {
      if (i === instructions.length - 1) {
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 15px system-ui, sans-serif';
      }
      ctx.fillText(instructions[i], 0, y);
      y += 24;
    }

    ctx.restore();
  }

  function drawGameOverScreen(state, best) {
    const width = canvas.width / (window.devicePixelRatio || 1);
    const height = canvas.height / (window.devicePixelRatio || 1);

    ctx.fillStyle = 'rgba(6, 8, 14, 0.88)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2 - 50);

    ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('EXPEDITION TERMINATED', 0, -50);

    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Reactor fuel depleted. Ship drifting in the void.', 0, -15);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Planets Surveyed: ${state.surveyCount} / ${state.planets.length}`, 0, 30);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`Total Minerals Gathered: ${state.minerals}`, 0, 60);
    ctx.fillStyle = '#c084fc';
    ctx.fillText(`Best Survey Record: ${Math.max(best, state.surveyCount)}`, 0, 90);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('Press Space, Enter, or Click to Launch New Expedition', 0, 140);

    ctx.restore();
  }

  function drawPausedScreen() {
    const width = canvas.width / (window.devicePixelRatio || 1);
    const height = canvas.height / (window.devicePixelRatio || 1);

    ctx.fillStyle = 'rgba(6, 8, 14, 0.75)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.fillText('EXPEDITION PAUSED', 0, -10);

    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Press P or Space to resume', 0, 25);
    ctx.restore();
  }

  return {
    draw(state, screen, best) {
      const width = canvas.width / (window.devicePixelRatio || 1);
      const height = canvas.height / (window.devicePixelRatio || 1);

      // Camera centered on player
      const camX = state.player.x - width / 2;
      const camY = state.player.y - height / 2;

      drawStarfield(camX, camY, state.stars, state.nebulae, state.time);
      drawPlanets(camX, camY, state.planets, state.time);
      drawParticles(camX, camY, state.particles);
      drawFloatingTexts(camX, camY, state.floatingTexts);
      drawShip(camX, camY, state.player);

      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
        drawHUD(state, best);
      }

      if (screen === SCREEN_TITLE) {
        drawTitleScreen();
      } else if (screen === SCREEN_OVER) {
        drawGameOverScreen(state, best);
      } else if (screen === SCREEN_PAUSED) {
        drawPausedScreen();
      }
    }
  };
}
