const SPARK_COLORS = ['#f43f5e', '#fb7185', '#fde047', '#38bdf8', '#ffffff'];

/**
 * Spawns an anime-style shockwave ring at (x, y).
 */
function spawnShockwave(x, y, size = 56, color = '#f43f5e', duration = 420) {
  const ring = document.createElement('div');
  ring.setAttribute('aria-hidden', 'true');
  Object.assign(ring.style, {
    position: 'fixed',
    left: `${x - size / 2}px`,
    top: `${y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    border: `2.5px solid ${color}`,
    boxShadow: `0 0 14px ${color}, inset 0 0 8px ${color}`,
    pointerEvents: 'none',
    zIndex: '10000',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(ring);

  ring.animate(
    [
      { transform: 'scale(0.25)', opacity: 1 },
      { transform: 'scale(1.6)', opacity: 0 },
    ],
    { duration, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
  ).onfinish = () => ring.remove();
}

/**
 * Spawns radial anime sparkle particles bursting outward from (x, y).
 */
function spawnSparkBurst(x, y, count = 10, radius = 52) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const dist = radius * (0.65 + Math.random() * 0.55);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const size = 5 + Math.random() * 6;
    const color = SPARK_COLORS[i % SPARK_COLORS.length];

    const spark = document.createElement('div');
    spark.setAttribute('aria-hidden', 'true');
    // 4-point anime star SVG
    spark.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z"/></svg>`;
    Object.assign(spark.style, {
      position: 'fixed',
      left: `${x - size / 2}px`,
      top: `${y - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      pointerEvents: 'none',
      zIndex: '10001',
      filter: `drop-shadow(0 0 6px ${color})`,
      willChange: 'transform, opacity',
    });
    document.body.appendChild(spark);

    spark.animate(
      [
        { transform: 'translate(0px, 0px) scale(0.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.25) rotate(120deg)`, opacity: 0.9, offset: 0.5 },
        { transform: `translate(${dx * 1.25}px, ${dy * 1.25}px) scale(0) rotate(210deg)`, opacity: 0 },
      ],
      {
        duration: 480 + Math.random() * 140,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards',
      }
    ).onfinish = () => spark.remove();
  }
}

/**
 * Spawns a glowing trail spark along the flying heart's path.
 */
function spawnTrailSpark(x, y) {
  const size = 6 + Math.random() * 6;
  const color = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
  const dot = document.createElement('div');
  dot.setAttribute('aria-hidden', 'true');
  dot.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z"/></svg>`;
  Object.assign(dot.style, {
    position: 'fixed',
    left: `${x - size / 2}px`,
    top: `${y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    pointerEvents: 'none',
    zIndex: '9999',
    filter: `drop-shadow(0 0 8px ${color})`,
    willChange: 'transform, opacity',
  });
  document.body.appendChild(dot);

  const driftX = (Math.random() - 0.5) * 18;
  const driftY = (Math.random() - 0.5) * 18;

  dot.animate(
    [
      { transform: 'translate(0, 0) scale(1.2) rotate(0deg)', opacity: 1 },
      { transform: `translate(${driftX}px, ${driftY}px) scale(0) rotate(90deg)`, opacity: 0 },
    ],
    { duration: 360, easing: 'ease-out', fill: 'forwards' }
  ).onfinish = () => dot.remove();
}

/**
 * Flashy anime-style flying heart animation from a clicked wishlist button
 * to the navbar wishlist icon, complete with shockwaves, sparkles & comet trail.
 */
export function flyToWishlist(sourceEl) {
  if (!sourceEl) return;

  const targetEl = document.querySelector('[data-wishlist-target="true"]');
  if (!targetEl) return;

  const from = sourceEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();

  const startX = from.left + from.width / 2;
  const startY = from.top + from.height / 2;
  const endX = to.left + to.width / 2;
  const endY = to.top + to.height / 2;

  // Immediate launch burst on the card heart
  spawnShockwave(startX, startY, 44, '#f43f5e', 380);
  spawnSparkBurst(startX, startY, 8, 42);

  // Create glowing flying heart
  const flyer = document.createElement('div');
  flyer.setAttribute('aria-hidden', 'true');
  flyer.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="#f43f5e" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;

  Object.assign(flyer.style, {
    position: 'fixed',
    left: `${startX - 12}px`,
    top: `${startY - 12}px`,
    width: '24px',
    height: '24px',
    pointerEvents: 'none',
    zIndex: '10002',
    filter: 'drop-shadow(0 0 12px #f43f5e) drop-shadow(0 0 22px #fb7185)',
    willChange: 'transform, opacity',
  });

  document.body.appendChild(flyer);

  // Dynamic upward arc midpoint
  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 110;

  // Spawn glittering comet trail sparks along the flight arc
  const trailInterval = setInterval(() => {
    const r = flyer.getBoundingClientRect();
    spawnTrailSpark(r.left + r.width / 2, r.top + r.height / 2);
  }, 32);

  const animation = flyer.animate(
    [
      {
        transform: 'translate(0px, 0px) scale(1.2) rotate(-18deg)',
        opacity: 1,
        offset: 0,
      },
      {
        transform: `translate(${midX - startX}px, ${midY - startY}px) scale(1.75) rotate(14deg)`,
        opacity: 1,
        offset: 0.42,
      },
      {
        transform: `translate(${endX - startX}px, ${endY - startY}px) scale(0.6) rotate(360deg)`,
        opacity: 0.95,
        offset: 1,
      },
    ],
    {
      duration: 600,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    }
  );

  animation.onfinish = () => {
    clearInterval(trailInterval);
    flyer.remove();

    // Anime impact shockwave + sparkle explosion at navbar heart
    const freshTo = targetEl.getBoundingClientRect();
    const hitX = freshTo.left + freshTo.width / 2;
    const hitY = freshTo.top + freshTo.height / 2;
    spawnShockwave(hitX, hitY, 54, '#fb7185', 420);
    spawnSparkBurst(hitX, hitY, 12, 48);

    // Punchy spring bounce on the navbar icon & badge
    targetEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.5) rotate(-12deg)' },
        { transform: 'scale(0.85) rotate(8deg)' },
        { transform: 'scale(1.18) rotate(-4deg)' },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      {
        duration: 460,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      }
    );
  };
}

/**
 * Punchy anime pop animation on the clicked wishlist button itself.
 */
export function popHeartButton(el) {
  if (!el) return;
  el.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.5) rotate(-14deg)' },
      { transform: 'scale(0.82) rotate(10deg)' },
      { transform: 'scale(1.15) rotate(-4deg)' },
      { transform: 'scale(1) rotate(0deg)' },
    ],
    {
      duration: 400,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    }
  );
}

const CART_SPARK_COLORS = ['#2d7d90', '#67c4d6', '#a6d5dd', '#fde047', '#ffffff'];

/**
 * Anime reverse-shatter / poof animation when removing from wishlist.
 */
export function removeHeartBurst(sourceEl) {
  if (!sourceEl) return;
  const r = sourceEl.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;

  // Quick deflate shake on the button
  sourceEl.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(0.75) rotate(-12deg)' },
      { transform: 'scale(1.08) rotate(6deg)' },
      { transform: 'scale(1) rotate(0deg)' },
    ],
    { duration: 300, easing: 'ease-out' }
  );

  // Soft fading shatter ring
  spawnShockwave(x, y, 36, '#94a3b8', 320);

  // Fading muted-rose puff particles
  const puffColors = ['#fda4af', '#cbd5e1', '#94a3b8'];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
    const dist = 24 + Math.random() * 18;
    const size = 6 + Math.random() * 5;
    const color = puffColors[i % puffColors.length];
    const dot = document.createElement('div');
    dot.setAttribute('aria-hidden', 'true');
    Object.assign(dot.style, {
      position: 'fixed',
      left: `${x - size / 2}px`,
      top: `${y - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      background: color,
      pointerEvents: 'none',
      zIndex: '10001',
    });
    document.body.appendChild(dot);
    dot.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 0.9 },
        { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0)`, opacity: 0 },
      ],
      { duration: 360, easing: 'ease-out', fill: 'forwards' }
    ).onfinish = () => dot.remove();
  }

  // Subtle dip on the navbar wishlist icon
  const targetEl = document.querySelector('[data-wishlist-target="true"]');
  if (targetEl) {
    targetEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.82)' },
        { transform: 'scale(1)' },
      ],
      { duration: 280, easing: 'ease-out' }
    );
  }
}

/**
 * Flashy anime-style flying cart icon animation to the navbar cart badge.
 */
export function flyToCart(sourceEl) {
  if (!sourceEl) return;

  const targetEl = document.querySelector('[data-cart-target="true"]');
  if (!targetEl) return;

  const from = sourceEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();

  const startX = from.left + from.width / 2;
  const startY = from.top + from.height / 2;
  const endX = to.left + to.width / 2;
  const endY = to.top + to.height / 2;

  // Launch shockwave & sparkle burst in Cartify sea-glass teal
  spawnShockwave(startX, startY, 50, '#2d7d90', 380);
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.3;
    const dist = 34 + Math.random() * 20;
    const size = 6 + Math.random() * 5;
    const color = CART_SPARK_COLORS[i % CART_SPARK_COLORS.length];
    const spark = document.createElement('div');
    spark.setAttribute('aria-hidden', 'true');
    spark.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z"/></svg>`;
    Object.assign(spark.style, {
      position: 'fixed',
      left: `${startX - size / 2}px`,
      top: `${startY - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      pointerEvents: 'none',
      zIndex: '10001',
      filter: `drop-shadow(0 0 6px ${color})`,
    });
    document.body.appendChild(spark);
    spark.animate(
      [
        { transform: 'translate(0, 0) scale(0.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(1.2) rotate(130deg)`, opacity: 0 },
      ],
      { duration: 460, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
    ).onfinish = () => spark.remove();
  }

  // Glowing flying shopping bag icon
  const flyer = document.createElement('div');
  flyer.setAttribute('aria-hidden', 'true');
  flyer.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="#2d7d90" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
  Object.assign(flyer.style, {
    position: 'fixed',
    left: `${startX - 12}px`,
    top: `${startY - 12}px`,
    width: '24px',
    height: '24px',
    pointerEvents: 'none',
    zIndex: '10002',
    filter: 'drop-shadow(0 0 12px #2d7d90) drop-shadow(0 0 22px #67c4d6)',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(flyer);

  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 115;

  const trailInterval = setInterval(() => {
    const r = flyer.getBoundingClientRect();
    spawnTrailSpark(r.left + r.width / 2, r.top + r.height / 2);
  }, 32);

  const animation = flyer.animate(
    [
      { transform: 'translate(0px, 0px) scale(1.15) rotate(-14deg)', opacity: 1, offset: 0 },
      { transform: `translate(${midX - startX}px, ${midY - startY}px) scale(1.65) rotate(12deg)`, opacity: 1, offset: 0.42 },
      { transform: `translate(${endX - startX}px, ${endY - startY}px) scale(0.6) rotate(360deg)`, opacity: 0.95, offset: 1 },
    ],
    { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
  );

  animation.onfinish = () => {
    clearInterval(trailInterval);
    flyer.remove();

    const freshTo = targetEl.getBoundingClientRect();
    const hitX = freshTo.left + freshTo.width / 2;
    const hitY = freshTo.top + freshTo.height / 2;
    spawnShockwave(hitX, hitY, 54, '#67c4d6', 420);
    spawnSparkBurst(hitX, hitY, 12, 48);

    targetEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.5) rotate(-10deg)' },
        { transform: 'scale(0.86) rotate(8deg)' },
        { transform: 'scale(1.16) rotate(-4deg)' },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 460, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
    );
  };
}
