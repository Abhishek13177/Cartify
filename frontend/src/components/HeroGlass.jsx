import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import './HeroGlass.css';

const DEFAULT_VIDEO = '/morphs/360rotation.mp4';

// Hovering any of the 4 category cards smoothly morphs the hero video into that item.
const HERO_CATEGORIES = [
  {
    index: 1,
    label: 'Footwear',
    category: 'Footwear',
    image: '/hero-cats/footwear.jpg',
    video: '/morphs/nike.mp4',
  },
  {
    index: 2,
    label: 'Clothing & Bags',
    category: 'Apparel',
    image: '/hero-cats/bags.jpg',
    video: '/morphs/purse.mp4',
  },
  {
    index: 3,
    label: 'Kitchen',
    category: 'Kitchen',
    image: '/hero-cats/kitchen.jpg',
    video: '/morphs/kitchen.mp4',
  },
  {
    index: 4,
    label: 'Headphones & Tech',
    category: 'Electronics',
    image: '/hero-cats/headphones.jpg',
    video: '/morphs/headphone.mp4',
  },
];

const HeroGlass = ({ onShopNow, selectedCategory = '', onSelectCategory }) => {
  const sectionRef = useRef(null);
  const videoRefs = useRef({});
  const loopVidARef = useRef(null);
  const loopVidBRef = useRef(null);
  const activeLoopSlotRef = useRef('A');
  const crossfadingRef = useRef(false);
  const [activeLoopSlot, setActiveLoopSlot] = useState('A');
  // 0 = default 360° rotating glass sculpture
  const [activeIndex, setActiveIndex] = useState(0);

  // Seamless dual-video crossfade loop for 360rotation.mp4 (eliminates hard loop cut)
  useEffect(() => {
    const vidA = loopVidARef.current;
    const vidB = loopVidBRef.current;
    if (!vidA || !vidB) return;

    const FADE_LEAD = 0.9; // start fading next copy 0.9s before current ends

    const handleTimeUpdate = (slot) => (e) => {
      if (activeIndex !== 0) return;
      if (activeLoopSlotRef.current !== slot || crossfadingRef.current) return;

      const current = e.currentTarget;
      if (!current.duration || current.duration < 2) return;

      if (current.duration - current.currentTime <= FADE_LEAD) {
        crossfadingRef.current = true;
        const nextSlot = slot === 'A' ? 'B' : 'A';
        const nextVid = nextSlot === 'A' ? vidA : vidB;

        nextVid.currentTime = 0;
        nextVid.play().catch(() => {});
        activeLoopSlotRef.current = nextSlot;
        setActiveLoopSlot(nextSlot);

        setTimeout(() => {
          current.pause();
          crossfadingRef.current = false;
        }, 950);
      }
    };

    const onTimeA = handleTimeUpdate('A');
    const onTimeB = handleTimeUpdate('B');
    vidA.addEventListener('timeupdate', onTimeA);
    vidB.addEventListener('timeupdate', onTimeB);

    return () => {
      vidA.removeEventListener('timeupdate', onTimeA);
      vidB.removeEventListener('timeupdate', onTimeB);
    };
  }, [activeIndex]);

  // Control video playback cleanly: only play the active clip, pause the rest (saves CPU/GPU)
  useEffect(() => {
    const vidA = loopVidARef.current;
    const vidB = loopVidBRef.current;
    if (activeIndex === 0) {
      const currentLoopVid = activeLoopSlotRef.current === 'A' ? vidA : vidB;
      currentLoopVid?.play().catch(() => {});
    } else {
      vidA?.pause();
      vidB?.pause();
    }

    HERO_CATEGORIES.forEach((item) => {
      const vid = videoRefs.current[item.index];
      if (!vid) return;

      if (activeIndex === item.index) {
        if (vid.readyState === 0) vid.load();
        vid.currentTime = 0;
        vid.play().catch((err) => console.warn(`Morph video (${item.label}):`, err));
      } else {
        vid.pause();
      }
    });
  }, [activeIndex]);

  // Pause all hero videos when scrolled off-screen to save CPU/GPU/memory
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          loopVidARef.current?.pause();
          loopVidBRef.current?.pause();
          Object.values(videoRefs.current).forEach((v) => v?.pause());
        } else if (activeIndex === 0) {
          const activeLoop = activeLoopSlotRef.current === 'A' ? loopVidARef.current : loopVidBRef.current;
          activeLoop?.play().catch(() => {});
        } else {
          videoRefs.current[activeIndex]?.play().catch(() => {});
        }
      },
      { rootMargin: '250px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [activeIndex]);

  // Smooth spring-driven mouse parallax on the video stage & counter-parallax on the hero card
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothMouseX = useSpring(mouseX, { stiffness: 75, damping: 20, mass: 0.6 });
  const smoothMouseY = useSpring(mouseY, { stiffness: 75, damping: 20, mass: 0.6 });

  const stageTranslateX = useTransform(smoothMouseX, [-1, 1], [-18, 18]);
  const stageTranslateY = useTransform(smoothMouseY, [-1, 1], [-12, 12]);
  const cardTranslateX = useTransform(smoothMouseX, [-1, 1], [6, -6]);
  const cardTranslateY = useTransform(smoothMouseY, [-1, 1], [4, -4]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
    mass: 0.4,
  });

  const stageScrollY = useTransform(smoothScroll, [0, 1], [0, 70]);
  const stageScrollScale = useTransform(smoothScroll, [0, 1], [1, 1.12]);
  const cardScrollY = useTransform(smoothScroll, [0, 1], [0, -48]);
  const cardScrollOpacity = useTransform(smoothScroll, [0, 0.72], [1, 0]);
  const cueOpacity = useTransform(smoothScroll, [0, 0.15], [1, 0]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      mouseX.set((e.clientX / window.innerWidth) * 2 - 1);
      mouseY.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    const handleMouseLeave = () => {
      mouseX.set(0);
      mouseY.set(0);
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [mouseX, mouseY]);

  return (
    <section ref={sectionRef} className="hero-glass-section">
      {/* Lightweight Photorealistic Glass Video Stage */}
      <motion.div
        className="hero-glass-bg-stage"
        aria-hidden="true"
        style={{
          x: stageTranslateX,
          y: stageTranslateY,
          translateY: stageScrollY,
          scale: stageScrollScale,
        }}
      >
        <div className="hero-glass-ambient-glow" />

        {/* Default 360° rotating glass sculpture — dual-buffer crossfade for seamless looping */}
        <video
          ref={loopVidARef}
          src={DEFAULT_VIDEO}
          className={`hero-morph-video hero-loop-video ${activeIndex === 0 && activeLoopSlot === 'A' ? 'is-visible' : ''}`}
          autoPlay
          muted
          playsInline
          preload="auto"
        />
        <video
          ref={loopVidBRef}
          src={DEFAULT_VIDEO}
          className={`hero-morph-video hero-loop-video ${activeIndex === 0 && activeLoopSlot === 'B' ? 'is-visible' : ''}`}
          muted
          playsInline
          preload="auto"
        />

        {/* Category morph clips (lazy metadata preload — zero initial slowdown) */}
        {HERO_CATEGORIES.map((item) => (
          <video
            key={item.index}
            ref={(el) => {
              videoRefs.current[item.index] = el;
            }}
            src={item.video}
            className={`hero-morph-video ${activeIndex === item.index ? 'is-visible' : ''}`}
            muted
            playsInline
            preload="metadata"
          />
        ))}
      </motion.div>

      {/* Subtle bottom melt into page background */}
      <div className="hero-glass-bottom-fade" aria-hidden="true" />

      {/* Wide, Ultra-Clear Transparent Glass Hero Banner */}
      <div className="hero-glass-foreground">
        <motion.div
          className="hero-glass-card"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          style={{
            x: cardTranslateX,
            y: cardTranslateY,
            translateY: cardScrollY,
            opacity: cardScrollOpacity,
          }}
        >
          <span className="hero-glass-kicker">Cartify Store</span>
          <h1 className="hero-glass-title">cartify®</h1>
          <p className="hero-glass-subtitle">
            Everyday tech, apparel, and living essentials — thoughtfully curated and effortlessly delivered.
          </p>

          <div className="hero-glass-actions">
            <button className="hero-glass-btn-primary" onClick={onShopNow}>
              Shop Now
            </button>
          </div>

          {/* 4 Hero Category Cards — hovering any card plays its photorealistic morph clip */}
          <div
            className="hero-categories-grid"
            onMouseLeave={() => setActiveIndex(0)}
          >
            {HERO_CATEGORIES.map((item) => {
              const isSelected = selectedCategory === item.category;
              const isHovered = activeIndex === item.index;
              return (
                <button
                  key={item.label}
                  type="button"
                  className={`hero-category-card ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(item.index)}
                  onFocus={() => setActiveIndex(item.index)}
                  onBlur={() => setActiveIndex(0)}
                  onClick={() => onSelectCategory?.(item.category)}
                >
                  <span className="hero-cat-arrow" aria-hidden="true">
                    <ArrowUpRight size={13} />
                  </span>
                  <div className="hero-cat-img-box">
                    <img src={item.image} alt={item.label} className="hero-cat-img" />
                  </div>
                  <span className="hero-cat-title">{item.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Minimal Scroll Cue */}
      <motion.div
        className="hero-glass-scroll-cue"
        style={{ opacity: cueOpacity }}
        aria-hidden="true"
      >
        <span className="hero-glass-scroll-label">Scroll</span>
        <span className="hero-glass-scroll-line" />
      </motion.div>
    </section>
  );
};

export default HeroGlass;
