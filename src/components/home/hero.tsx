'use client';

import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import styles from './hero.module.css';

const slides = [
  {
    label: 'Fresh produce',
    title: 'Freshness starts here.',
    description: 'Discover vibrant fruits and vegetables for a fresher everyday.',
    image: 'fresh-produce',
    alt: 'Fresh tomatoes, eggplants, lime and leafy greens',
  },
  {
    label: 'Pantry essentials',
    title: 'Good food. Every day.',
    description: 'Find the everyday essentials that make your kitchen feel complete.',
    image: 'pantry-essentials',
    alt: 'Rice, lentils, mustard oil and eggs',
  },
  {
    label: 'Everyday shopping',
    title: 'More time for living.',
    description: 'Your grocery shopping, made beautifully simple.',
    image: 'everyday-shopping',
    alt: 'A canvas tote filled with everyday groceries',
  },
] as const;
const interval = 3000;

export function Hero() {
  const [active, setActive] = useState(0);
  const [settledImages, setSettledImages] = useState<string[]>([]);
  const [playing, setPlaying] = useState(true);
  const reduced = useReducedMotion();
  const touch = useRef<number | null>(null);
  const rotating = playing && !reduced;
  const slide = slides[active] ?? slides[0];

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(
      () => setActive((value) => (value + 1) % slides.length),
      interval,
    );
    return () => window.clearTimeout(timer);
  }, [active, rotating]);

  function navigate(direction: number) {
    setActive((value) => (value + direction + slides.length) % slides.length);
  }

  return (
    <section
      className={styles.hero}
      aria-label="Grocery collections"
      aria-roledescription="carousel"
      onTouchStart={(event) => {
        touch.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const end = event.changedTouches[0]?.clientX;
        const start = touch.current;
        touch.current = null;
        if (start === null || end === undefined) return;
        const distance = end - start;
        if (Math.abs(distance) > 50) navigate(distance < 0 ? 1 : -1);
      }}
    >
      <div className={styles.stage}>
        <div className={styles.copy} aria-live={rotating ? 'off' : 'polite'}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
              className={styles.words}
            >
              <p className={styles.label}>
                0{active + 1} / {slide.label}
              </p>
              <h1>{slide.title}</h1>
              <p className={styles.description}>{slide.description}</p>
              <Link href="/shop" className="button button-accent button-lg">
                Shop Now <ArrowUpRight size={19} aria-hidden="true" />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className={styles.visual}>
          {slides.map((item, index) => (
            <motion.div
              key={item.image}
              className={styles.photo}
              initial={false}
              animate={{
                opacity: active === index ? 1 : 0,
                scale: active === index && rotating ? 1.045 : 1,
              }}
              transition={{
                opacity: { duration: reduced ? 0 : 0.32 },
                scale: { duration: reduced ? 0 : 3, ease: 'easeOut' },
              }}
              aria-hidden={active !== index}
            >
              {!settledImages.includes(item.image) && (
                <span
                  className="nitya-image-placeholder nitya-skeleton nitya-hero-placeholder"
                  aria-hidden="true"
                />
              )}
              <Image
                src={`/images/hero/${item.image}.webp`}
                alt={item.alt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                loading="eager"
                onLoad={() =>
                  setSettledImages((previous) =>
                    previous.includes(item.image) ? previous : [...previous, item.image],
                  )
                }
                onError={() =>
                  setSettledImages((previous) =>
                    previous.includes(item.image) ? previous : [...previous, item.image],
                  )
                }
              />
            </motion.div>
          ))}
        </div>
      </div>
      <div className={styles.controls}>
        <span className={styles.counter}>0{active + 1} / 03</span>
        <div className={styles.progress}>
          {slides.map((item, index) => (
            <button
              key={item.image}
              type="button"
              aria-label={`Show ${item.label}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => setActive(index)}
              className={styles.track}
            >
              <span className={styles.rail}>
                {index === active && (
                  <motion.span
                    key={`${active}-${rotating}`}
                    initial={{ scaleX: rotating ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: rotating ? 3 : 0, ease: 'linear' }}
                    className={styles.fill}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.control}
          aria-label="Previous slide"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={19} />
        </button>
        <button
          type="button"
          className={styles.control}
          aria-label="Next slide"
          onClick={() => navigate(1)}
        >
          <ArrowRight size={19} />
        </button>
        {!reduced && (
          <button
            type="button"
            className={styles.control}
            aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
        )}
      </div>
    </section>
  );
}
