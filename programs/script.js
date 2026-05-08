(() => {
  'use strict';

  // ---------- Utilities ----------
  const $ = (id) => document.getElementById(id);

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  const formatMMSS = (totalSeconds) => {
    const s = Math.max(0, Math.floor(totalSeconds));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const randBetween = (min, max) => Math.random() * (max - min) + min;

  // Smooth scroll helper with fallback
  const smoothScrollToEl = (el) => {
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
    }
  };

  // ---------- State ----------
  const state = {
    running: false,
    monitoringActive: false,
    emergencyArmed: false,
    emergencyTriggered: false,

    aiPopupShownRecently: false,
    aiPopupCooldownMs: 10_000,
    lastPopupAt: 0,

    monitoringTimerId: null,
    riskProbeTimerId: null,
    emergencyCountdownId: null,

    risk: 0, // 0..100
    travelerX: 90, // map marker animation offset
  };

  // ---------- Elements ----------

  const screenLanding = $('screen-landing');
  const screenRoute = $('screen-route');
  const screenAlert = $('screen-alert');

  const backToLandingBtn = $('backToLandingBtn');

  const routeForm = $('routeForm');
  const sourceSelect = $('sourceSelect');
  const destinationSelect = $('destinationSelect');

  const landingStatus = $('landingStatus');

  const startMonitoringBtn = $('startMonitoringBtn');

  const modalSafe = $('modal-safe');
  const btnYesSafe = $('btnYesSafe');
  const btnNoSafe = $('btnNoSafe');

  const safeModalFooter = $('safeModalFooter');

  const modalEmergency = $('modal-emergency');
  const countdownEl = $('countdown');
  const btnIAmSafe = $('btnSafeIAmSafe');
  const emergencyLog = $('emergencyLog');

  const resetBtn = $('resetBtn');
  const backToRouteBtn = $('backToRouteBtn');

  // Stats
  const statSafetyScore = $('statSafetyScore');
  const statCrowd = $('statCrowd');
  const statLighting = $('statLighting');
  const statCrime = $('statCrime');

  const barSafety = $('barSafety');
  const barCrowd = $('barCrowd');
  const barLighting = $('barLighting');
  const barCrime = $('barCrime');

  // Route map elements
  const travelerDot = $('travelerDot');

  // Emergency alert contents
  const alertGPS = $('alertGPS');
  const alertCall = $('alertCall');
  const alertContacts = $('alertContacts');
  const alertConsole = $('alertConsole');
  const threatVector = $('threatVector');

  // Toast
  const toastEl = $('toast');

  // Safe route SVG paths
  const safePath = $('safePath');
  const dangerPath = $('dangerPath');

  // ---------- Toast / Error UI ----------

  // Futuristic neon-red validation errors.
  const ERROR_CSS_ID = 'ns-error-kf';
  const getErrorEl = () => toastEl;

  let toastTimer = null;

  let errorTimer = null;
  const showError = (msg, ms = 3200) => {
    if (!toastEl) return;

    // switch toast appearance to neon-red
    toastEl.hidden = false;
    toastEl.textContent = msg;
    toastEl.style.borderColor = 'rgba(255,0,93,.55)';
    toastEl.style.boxShadow = '0 0 0 1px rgba(255,0,93,.18) inset, 0 20px 70px rgba(255,0,93,.22)';
    toastEl.style.background = 'rgba(70,0,25,.45)';
    toastEl.style.color = 'rgba(255,220,230,.98)';

    // animation feel
    if (!document.getElementById(ERROR_CSS_ID)) {
      const style = document.createElement('style');
      style.id = ERROR_CSS_ID;
      style.textContent = `
        @keyframes errorNeonFlicker{
          0%{filter:brightness(1)}
          35%{filter:brightness(1.8) drop-shadow(0 0 18px rgba(255,0,93,.55))}
          65%{filter:brightness(1.2)}
          100%{filter:brightness(1)}
        }
      `;
      document.head.appendChild(style);
    }

    toastEl.style.animation = 'errorNeonFlicker 0.85s ease-in-out infinite';

    if (toastTimer) window.clearTimeout(toastTimer);
    if (errorTimer) window.clearTimeout(errorTimer);

    errorTimer = window.setTimeout(() => {
      toastEl.hidden = true;
      toastEl.style.animation = '';
      // restore default toast styling (best-effort)
      toastEl.style.borderColor = '';
      toastEl.style.boxShadow = '';
      toastEl.style.background = '';
      toastEl.style.color = '';
    }, ms);
  };

  const clearError = () => {
    if (!toastEl) return;
    if (errorTimer) window.clearTimeout(errorTimer);
    toastEl.hidden = true;
    toastEl.style.animation = '';
    toastEl.style.borderColor = '';
    toastEl.style.boxShadow = '';
    toastEl.style.background = '';
    toastEl.style.color = '';
  };

  const validateRouteInput = () => {
    const src = sourceSelect?.value?.trim();
    const dst = destinationSelect?.value?.trim();

    if (!src) return { ok: false, msg: 'Please select a source.' };
    if (!dst) return { ok: false, msg: 'Please select a destination.' };
    if (src === dst) return { ok: false, msg: 'Source and destination cannot be the same.' };

    return { ok: true };
  };

  const isInputValidOrNotify = () => {
    const v = validateRouteInput();
    if (v.ok) return true;
    showError(v.msg);
    return false;
  };

  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.hidden = false;
    toastEl.textContent = msg;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  };

  // ---------- Screen Switching ----------
  const showOnly = (screen) => {
    const screens = [screenLanding, screenRoute, screenAlert].filter(Boolean);
    for (const s of screens) s.classList.remove('active');

    if (screenLanding === screen && screenLanding) screenLanding.classList.add('active');
    if (screenRoute === screen && screenRoute) screenRoute.classList.add('active');
    if (screenAlert === screen && screenAlert) screenAlert.classList.add('active');

    // Ensure hidden sections toggle for modal flow too
    if (screenLanding) screenLanding.hidden = screen !== screenLanding;
    if (screenRoute) screenRoute.hidden = screen !== screenRoute;
    if (screenAlert) screenAlert.hidden = screen !== screenAlert;
  };

  const setSectionVisibility = () => {
    // HTML uses class active and hidden attributes for some sections
    // Keep it simple and explicit.
    screenLanding && (screenLanding.hidden = false);
    screenRoute && (screenRoute.hidden = true);
    screenAlert && (screenAlert.hidden = true);
    // Toggle active class
    screenLanding && screenLanding.classList.add('active');
    screenRoute && screenRoute.classList.remove('active');
    screenAlert && screenAlert.classList.remove('active');
  };

  // ---------- AI Route Visualization ----------
  const applyTelemetryToUI = (telemetry) => {
    const { safetyScore, crowd, lighting, crimeRisk } = telemetry;

    statSafetyScore.textContent = `${safetyScore}%`;
    statCrowd.textContent = `${crowd}%`;
    statLighting.textContent = `${lighting}%`;
    statCrime.textContent = `${crimeRisk}%`;

    if (barSafety) barSafety.style.width = `${clamp(safetyScore, 0, 100)}%`;
    if (barCrowd) barCrowd.style.width = `${clamp(crowd, 0, 100)}%`;
    if (barLighting) barLighting.style.width = `${clamp(lighting, 0, 100)}%`;
    if (barCrime) barCrime.style.width = `${clamp(crimeRisk, 0, 100)}%`;

    // Change map emphasis based on safety score
    if (safePath && dangerPath) {
      const safeOpacity = clamp((safetyScore / 100) * 1.0, 0.25, 1);
      const dangerOpacity = clamp((crimeRisk / 100) * 1.0, 0.25, 1);
      safePath.style.opacity = String(safeOpacity);
      dangerPath.style.opacity = String(dangerOpacity);
    }
  };

  const computeTelemetry = () => {
    // Heuristic pseudo-AI model.
    const crowd = Math.round(randBetween(25, 92));
    const lighting = Math.round(randBetween(18, 95));
    const crimeRisk = Math.round(randBetween(12, 88));

    // Higher crowd can be safer (visibility) or dangerous (confusion). We'll make it mostly neutral.
    // Safety tends to improve with better lighting and lower crime risk.
    const safetyScore = Math.round(
      clamp(
        100
          - crimeRisk * 0.72
          - (crowd - 50) * 0.18
          + lighting * 0.55
          - randBetween(-6, 6),
        8,
        98
      )
    );

    return { safetyScore, crowd, lighting, crimeRisk };
  };

  const computeThreatVector = () => {
    // For emergency screen.
    const vector = Math.round(randBetween(70, 98));
    return vector;
  };

  // ---------- Monitoring Logic ----------
  const HIGHRISK_THRESHOLD = 78;

  const setMonitoringStatus = (msg) => {
    if (landingStatus) landingStatus.textContent = msg;
  };

  const showModal = (modal) => {
    if (!modal) return;
    modal.hidden = false;
    modal.style.opacity = '0';
    modal.style.transition = 'opacity .18s ease';
    requestAnimationFrame(() => {
      modal.style.opacity = '1';
    });
  };

  const hideModal = (modal) => {
    if (!modal) return;
    modal.style.opacity = '1';
    modal.style.transition = 'opacity .18s ease';
    modal.style.opacity = '0';
    window.setTimeout(() => {
      modal.hidden = true;
      modal.style.opacity = '';
    }, 180);
  };

  const resetMonitoringTimers = () => {
    if (state.monitoringTimerId) window.clearInterval(state.monitoringTimerId);
    if (state.riskProbeTimerId) window.clearInterval(state.riskProbeTimerId);
    if (state.emergencyCountdownId) window.clearInterval(state.emergencyCountdownId);

    state.monitoringTimerId = null;
    state.riskProbeTimerId = null;
    state.emergencyCountdownId = null;
  };

  const stopAllModes = () => {
    state.running = false;
    state.monitoringActive = false;
    state.emergencyArmed = false;
    state.emergencyTriggered = false;
    resetMonitoringTimers();
    hideModal(modalSafe);
    hideModal(modalEmergency);
  };

  const openSafetyCheck = () => {
    // avoid constant notifications
    const now = Date.now();
    if (state.aiPopupShownRecently) {
      if (now - state.lastPopupAt < state.aiPopupCooldownMs) return;
    }

    state.aiPopupShownRecently = true;
    state.lastPopupAt = now;

    if (safeModalFooter) {
      safeModalFooter.innerHTML = `<span class="muted">AI says: </span><span style="font-family:var(--fontOrbit)">${Math.round(state.risk)}% risk detected</span>`;
    }

    showModal(modalSafe);
  };

  const closeSafetyCheck = () => {
    hideModal(modalSafe);
  };

  const startEmergencyCountdown = () => {
    if (state.emergencyArmed || state.emergencyTriggered) return;

    state.emergencyArmed = true;
    showModal(modalEmergency);
    const emergencySeconds = Math.round(randBetween(16, 24));

    if (emergencyLog) emergencyLog.innerHTML = '';

    let remaining = emergencySeconds;
    countdownEl.textContent = formatMMSS(remaining);

    const tick = () => {
      remaining -= 1;
      countdownEl.textContent = formatMMSS(remaining);

      if (emergencyLog) {
        const p = Math.round((1 - remaining / emergencySeconds) * 100);
        emergencyLog.innerHTML = `<span class="muted">Response pipeline: </span>${p}% engaged`;
      }

      if (remaining <= 0) {
        stopCountdown();
        triggerEmergencyAlert();
      }
    };

    const stopCountdown = () => {
      if (state.emergencyCountdownId) {
        window.clearInterval(state.emergencyCountdownId);
        state.emergencyCountdownId = null;
      }
    };

    state.emergencyCountdownId = window.setInterval(tick, 1000);

    // Add small visual flair to emergency modal via inline style toggles.
    const emergencyCard = modalEmergency?.querySelector('.emergency-card');
    if (emergencyCard) {
      emergencyCard.style.animation = 'none';
      // reflow
      void emergencyCard.offsetWidth;
      emergencyCard.style.animation = 'emergencyShake 0.35s ease-in-out infinite alternate';
    }

    // inject keyframes once
    if (!document.getElementById('ns-emergency-kf')) {
      const style = document.createElement('style');
      style.id = 'ns-emergency-kf';
      style.textContent = `@keyframes emergencyShake{0%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-3px,0)}100%{transform:translate3d(0,2px,0)}}`;
      document.head.appendChild(style);
    }
  };

  const cancelEmergencyCountdown = () => {
    if (!state.emergencyArmed) {
      hideModal(modalEmergency);
      return;
    }
    state.emergencyArmed = false;
    state.emergencyTriggered = false;

    if (state.emergencyCountdownId) {
      window.clearInterval(state.emergencyCountdownId);
      state.emergencyCountdownId = null;
    }

    // Stop emergency animation
    const emergencyCard = modalEmergency?.querySelector('.emergency-card');
    if (emergencyCard) emergencyCard.style.animation = '';

    hideModal(modalEmergency);
    toast('Monitoring Continued');
    // reset risk slightly after user confirmed safe
    state.risk = clamp(state.risk - randBetween(18, 32), 0, 100);
  };

  const simulateTravelerMovement = () => {
    if (!travelerDot) return;

    // We'll move the marker subtly by updating cx.
    // Use a gentle random walk when monitoring is active.
    const speed = state.monitoringActive ? randBetween(0.25, 0.6) : 0;
    if (speed <= 0) return;

    state.travelerX += randBetween(0.8, 2.2) * speed;
    state.travelerX = clamp(state.travelerX, 90, 720);

    // Map coordinates in SVG: We'll map X in a simplified way to create motion.
    // This isn't a real path-follow; it's a premium demo feel.
    const cx = state.travelerX;
    const t = (cx - 90) / (720 - 90);
    const cy = 420 - t * 315 + Math.sin(t * Math.PI * 1.2) * 10;

    travelerDot.setAttribute('cx', String(cx));
    travelerDot.setAttribute('cy', String(cy));
  };

  const startRiskMonitoring = (initialTelemetry) => {
    state.monitoringActive = true;
    state.running = true;

    // Reset state
    state.emergencyArmed = false;
    state.emergencyTriggered = false;

    state.risk = clamp(
      100 - initialTelemetry.safetyScore + initialTelemetry.crimeRisk * 0.22,
      8,
      96
    );

    // Simulated AI console output: small periodic updates.
    const aiConsole = $('aiConsole');
    const riskModelLines = [
      'Boot sequence: completed',
      'Route scan: completed',
      'Responder matrix: online',
      'Unresponsiveness likelihood: recalibrating',
    ];

    let lineIdx = 0;

    const updateAIConsole = () => {
      if (!aiConsole) return;
      const pct = Math.round(state.risk);
      aiConsole.innerHTML = [
        `<div class="console-line">${riskModelLines[lineIdx % riskModelLines.length]}: <span class="muted">active</span></div>`,
        `<div class="console-line">Risk telemetry: <span class="muted">${pct}%</span></div>`,
        `<div class="console-line">Signal stability: <span class="muted">${Math.round(randBetween(62, 96))}%</span></div>`,
      ].join('');
      lineIdx += 1;
    };

    const baseTickMs = 650;

    state.monitoringTimerId = window.setInterval(() => {
      if (!state.monitoringActive || state.emergencyTriggered) return;

      // If emergency pre-mode is armed, freeze risk to avoid spawning additional UI.
      if (state.emergencyArmed) return;

      // risk drifts
      // We'll use a probabilistic event to occasionally spike into high-risk.
      const drift = randBetween(-1.4, 2.0);

      // Chance to spike (higher if crowd and crime risk were high)
      const spikeChance = clamp((initialTelemetry.crimeRisk + initialTelemetry.crowd) / 220, 0.08, 0.5);
      const spike = Math.random() < spikeChance * 0.12 ? randBetween(10, 20) : 0;

      // If safety score is high, reduce spike magnitude
      const damp = clamp(initialTelemetry.safetyScore / 100, 0.25, 1);
      state.risk = clamp(state.risk + drift + spike * (1 - 0.45 * damp), 0, 100);

      simulateTravelerMovement();

      // Update stats bars as risk changes (feel like live telemetry)
      if (barSafety && statSafetyScore) {
        const safetyScoreLive = clamp(Math.round(initialTelemetry.safetyScore - (state.risk - 55) * 0.25), 6, 99);
        statSafetyScore.textContent = `${safetyScoreLive}%`;
        barSafety.style.width = `${safetyScoreLive}%`;
      }

      // Trigger safety popup only during high-risk and not constantly
      if (state.risk >= HIGHRISK_THRESHOLD && !state.emergencyArmed) {
        openSafetyCheck();
      }

      // If risk falls after a safe answer, allow to continue.
      if (state.risk < 45 && state.aiPopupShownRecently) {
        // allow new checks later
        // don't reset lastPopupAt; cooldown handles it.
      }

      updateAIConsole();
    }, baseTickMs);

    // Separate probe timer for occasional small disturbances.
    state.riskProbeTimerId = window.setInterval(() => {
      if (!state.monitoringActive || state.emergencyTriggered) return;
      // small oscillation to feel alive
      state.risk = clamp(state.risk + randBetween(-3.2, 3.8), 0, 100);
    }, 2300);

    // initial telemetry update
    applyTelemetryToUI(initialTelemetry);
  };

  // ---------- Emergency Alert Screen ----------
  const triggerEmergencyAlert = () => {
    if (state.emergencyTriggered) return;
    state.emergencyTriggered = true;

    // stop monitoring but keep UI consistent
    state.monitoringActive = false;
    resetMonitoringTimers();

    // Close any open modals
    hideModal(modalSafe);
    hideModal(modalEmergency);

    // Populate alert screen
    const vector = computeThreatVector();
    if (threatVector) threatVector.textContent = `${vector}%`; // keep as percent feel

    if (alertGPS) alertGPS.textContent = `${(randBetween(24.7, 24.9)).toFixed(4)}, ${(randBetween(46.6, 46.9)).toFixed(4)} • Live`;
    if (alertCall) alertCall.textContent = 'Dialing nearest emergency dispatch...';
    if (alertContacts) alertContacts.textContent = 'Family & designated contacts: alerted (simulated)';

    if (alertConsole) {
      alertConsole.innerHTML = [
        `Routing to nearest support: <span class="muted">confirmed</span>`,
        `Crowd-safety sweep: <span class="muted">green corridor</span>`,
        `Live assistance channel: <span class="muted">open</span>`,
      ].join('');
    }

    // Flashing danger effects via inline styles on the document
    document.documentElement.style.setProperty('--ns-alert-mode', '1');

    // Toggle screens
    if (screenAlert) {
      showOnly(screenAlert);
      screenAlert.hidden = false;
      screenAlert.classList.add('active');
    }

    // Siren feel: add CSS animation to header (inline style + injected keyframes)
    const header = screenAlert?.querySelector('.screen-header');
    if (header) {
      if (!document.getElementById('ns-siren-kf')) {
        const style = document.createElement('style');
        style.id = 'ns-siren-kf';
        style.textContent = `
          @keyframes sirenFlash{0%{filter:brightness(1)}50%{filter:brightness(1.8)}100%{filter:brightness(1)}}
          @keyframes dangerWobble{0%{transform:translate3d(0,0,0)}40%{transform:translate3d(0,-2px,0)}80%{transform:translate3d(0,2px,0)}100%{transform:translate3d(0,0,0)}}
        `;
        document.head.appendChild(style);
      }
      header.style.animation = 'sirenFlash 0.55s ease-in-out infinite, dangerWobble 0.75s ease-in-out infinite';
    }

    toast('Emergency Alert Active');
  };

  const backToMonitoring = () => {
    // restore route screen
    if (header && screenAlert) {
      // stop animation
      const header = screenAlert?.querySelector('.screen-header');
      if (header) header.style.animation = '';
    }

    if (screenRoute) {
      showOnly(screenRoute);
      screenRoute.hidden = false;
      screenRoute.classList.add('active');
    }

    // reset everything
    state.emergencyArmed = false;
    state.emergencyTriggered = false;
    state.monitoringActive = false;
    resetMonitoringTimers();

    hideModal(modalSafe);
    hideModal(modalEmergency);

    // let user restart monitoring
    toast('Back to Monitoring');
  };

  // ---------- Events ----------
  backToLandingBtn?.addEventListener('click', () => {
    stopAllModes();
    // reset screens
    if (screenLanding) {
      screenLanding.hidden = false;
      screenLanding.classList.add('active');
    }
    if (screenRoute) {
      screenRoute.hidden = true;
      screenRoute.classList.remove('active');
    }
    if (screenAlert) {
      screenAlert.hidden = true;
      screenAlert.classList.remove('active');
    }

    // reset UI
    landingStatus && (landingStatus.textContent = '');
  });

  resetBtn?.addEventListener('click', () => {
    stopAllModes();
    // back to landing or route? We'll go to landing for demo.
    if (screenLanding) {
      screenLanding.hidden = false;
      screenLanding.classList.add('active');
    }
    if (screenRoute) {
      screenRoute.hidden = true;
      screenRoute.classList.remove('active');
    }
    if (screenAlert) {
      screenAlert.hidden = true;
      screenAlert.classList.remove('active');
    }
    // reset selected values
    if (sourceSelect) sourceSelect.value = '';
    if (destinationSelect) destinationSelect.value = '';
    landingStatus && (landingStatus.textContent = 'Demo reset. Choose a new route.');
  });

  backToRouteBtn?.addEventListener('click', () => {
    backToMonitoring();
  });

  routeForm?.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!isInputValidOrNotify()) {
      // Keep route/monitoring/emergency locked until valid input.
      if (screenRoute) screenRoute.hidden = true;
      if (screenAlert) screenAlert.hidden = true;
      if (screenLanding) {
        screenLanding.hidden = false;
        screenLanding.classList.add('active');
      }
      if (startMonitoringBtn) startMonitoringBtn.disabled = true;
      return;
    }

    const src = sourceSelect?.value;
    const dst = destinationSelect?.value;

    // Hard block against identical values (double safety)
    if (src === dst) {
      showError('Source and destination cannot be the same.');
      if (startMonitoringBtn) startMonitoringBtn.disabled = true;
      return;
    }


    // Route button: show AI route screen and scroll to it
    state.running = false;
    state.monitoringActive = false;
    state.emergencyArmed = false;
    state.emergencyTriggered = false;

    hideModal(modalSafe);
    hideModal(modalEmergency);

    if (screenRoute && screenLanding) {
      screenLanding.hidden = true;
      screenLanding.classList.remove('active');

      screenRoute.hidden = false;
      screenRoute.classList.add('active');
    }

    setMonitoringStatus('AI computing safest route…');

    const telemetry = computeTelemetry();
    applyTelemetryToUI(telemetry);

    // Simulate AI console finishing quickly
    const aiConsole = $('aiConsole');
    if (aiConsole) {
      aiConsole.innerHTML = [
        `<div class="console-line">Boot sequence: <span class="muted">completed</span></div>`,
        `<div class="console-line">Route scan: <span class="muted">analyzing crowd/lighting/crime</span></div>`,
        `<div class="console-line">Safest path: <span class="muted">selected</span></div>`,
      ].join('');
    }

    toast('Safest Route Ready');

    // Smooth scroll to route top
    if (screenRoute) smoothScrollToEl(screenRoute);

    // Enable monitoring button feel
    if (startMonitoringBtn) {
      startMonitoringBtn.disabled = false;
    }

    // Keep telemetry in state by attaching to a property
    state._lastTelemetry = telemetry;

    setTimeout(() => {
      setMonitoringStatus(`Safest corridor generated for: ${src} → ${dst}`);
    }, 420);

    // reset any timers
    resetMonitoringTimers();
  });

  startMonitoringBtn?.addEventListener('click', () => {
    if (!isInputValidOrNotify()) return;

    const telemetry = state._lastTelemetry || computeTelemetry();

    state._lastTelemetry = telemetry;

    toast('Live Monitoring Started');
    setMonitoringStatus('Live route monitoring online…');

    // If popup/old modes are open, close them
    hideModal(modalSafe);
    hideModal(modalEmergency);

    // Stop any existing monitoring before restarting
    resetMonitoringTimers();

    startRiskMonitoring(telemetry);
  });

  // Popup buttons
  btnYesSafe?.addEventListener('click', () => {
    closeSafetyCheck();
    // Reduce risk to avoid repeated popups
    state.risk = clamp(state.risk - randBetween(22, 36), 0, 100);
    toast('Monitoring Continued');
    // No further action; monitoring continues.
  });

  btnNoSafe?.addEventListener('click', () => {
    closeSafetyCheck();
    toast('Emergency Mode Armed');
    startEmergencyCountdown();
  });

  btnIAmSafe?.addEventListener('click', () => {
    cancelEmergencyCountdown();
  });

  // ---------- Init ----------
  const init = () => {
    // Set initial visibility state
    if (screenLanding && screenRoute && screenAlert) {
      screenLanding.hidden = false;
      screenRoute.hidden = true;
      screenAlert.hidden = true;
      screenLanding.classList.add('active');
      screenRoute.classList.remove('active');
      screenAlert.classList.remove('active');
    }

    // Ensure modals start hidden
    if (modalSafe) modalSafe.hidden = true;
    if (modalEmergency) modalEmergency.hidden = true;

    // Initialize bars to placeholders
    if (barSafety) barSafety.style.width = '0%';
    if (barCrowd) barCrowd.style.width = '0%';
    if (barLighting) barLighting.style.width = '0%';
    if (barCrime) barCrime.style.width = '0%';

    // Disable start monitoring until route computed
    if (startMonitoringBtn) {
      startMonitoringBtn.disabled = false; // keep enabled for demo
    }

    // Minimal traveler marker styling reset
    if (travelerDot) {
      travelerDot.setAttribute('cx', '90');
      travelerDot.setAttribute('cy', '420');
    }

    // Add subtle entrance animations via CSS-injected keyframes (no CSS file changes)
    if (!document.getElementById('ns-js-kf')) {
      const style = document.createElement('style');
      style.id = 'ns-js-kf';
      style.textContent = `
        .screen-header .chip{transform: translateY(0)}
      `;
      document.head.appendChild(style);
    }
  };

  document.addEventListener('visibilitychange', () => {
    // Pause monitoring if tab is not visible to keep demo stable.
    if (document.hidden) {
      state.monitoringActive = false;
      resetMonitoringTimers();
      hideModal(modalSafe);
      hideModal(modalEmergency);
    }
  });

  init();
})();

let emergencyTimer;

function startEmergencyTimer() {
    // Clear any existing timer first to avoid multiple alerts
    clearTimeout(emergencyTimer); 

    emergencyTimer = setTimeout(() => {
        alert("EMERGENCY ALERT: No response detected for 10 seconds!");
        // You can also call an async function here to notify the backend
    }, 10000); // 10000 milliseconds = 10 seconds
}