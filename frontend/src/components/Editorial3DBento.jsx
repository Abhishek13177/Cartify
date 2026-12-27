import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Tilt3DCard from './Tilt3DCard';
import './Editorial3DBento.css';

const Editorial3DBento = ({ onSelectCategory }) => {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.4,
  });

  const rotateX = useTransform(smoothScroll, [0, 1], [8, 0]);
  const scale = useTransform(smoothScroll, [0, 1], [0.96, 1]);
  const opacity = useTransform(smoothScroll, [0, 0.4, 1], [0.5, 0.92, 1]);

  const cards = [
    {
      id: 'bento-quality',
      eyebrow: 'WHY CARTIFY',
      title: 'Curated for quality.',
      desc: 'Every item is handpicked for design, durability, and everyday use.',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
      tone: 'dark',
    },
    {
      id: 'bento-shipping',
      eyebrow: 'FREE SHIPPING',
      title: 'Delivered to your door.',
      desc: 'Free delivery on every order with instant downloadable invoices.',
      image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
      tone: 'light',
    },
    {
      id: 'bento-returns',
      eyebrow: 'EASY RETURNS',
      title: '7-day hassle-free.',
      desc: 'Protected payments and instant support whenever you need it.',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800',
      tone: 'lavender',
    },
  ];

  return (
    <section ref={sectionRef} className="editorial-bento-section">
      <div className="editorial-bento-header">
        <span className="editorial-eyebrow">THE CARTIFY PROMISE</span>
        <h2 className="editorial-display-title">
          Built for better.<br />Made for everyday.
        </h2>
      </div>

      <motion.div
        className="editorial-bento-perspective"
        style={{
          rotateX,
          scale,
          opacity,
          transformPerspective: 1200,
        }}
      >
        <div className="editorial-bento-grid">
          {cards.map((card, idx) => (
            <Tilt3DCard
              key={card.id}
              className={`bento-3d-card bento-tone-${card.tone} ${idx === 0 ? 'bento-span-large' : ''}`}
              maxTilt={5}
              style={{ cursor: 'default' }}
            >
              <div className="bento-card-content">
                <div className="bento-top-row">
                  <span className="bento-eyebrow">{card.eyebrow}</span>
                </div>
                <h3 className="bento-title">{card.title}</h3>
                <p className="bento-desc">{card.desc}</p>
              </div>
              <div className="bento-media-layer">
                <img src={card.image} alt={card.title} className="bento-img" loading="lazy" />
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </motion.div>
    </section>
  );
};

export default Editorial3DBento;
