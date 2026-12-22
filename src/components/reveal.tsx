'use client';
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export function Reveal({
  children,
  className,
  as = 'div',
  index = 0,
  lift = false,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'header' | 'article';
  index?: number;
  lift?: boolean;
}) {
  const reduced = useReducedMotion();
  const Tag = as === 'header' ? motion.header : as === 'article' ? motion.article : motion.div;
  return (
    <Tag
      className={className}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{
        duration: reduced ? 0 : 0.3,
        delay: reduced ? 0 : (index % 6) * 0.04,
        ease: 'easeOut',
      }}
      whileHover={
        lift && !reduced ? { y: -3, transition: { duration: 0.22, delay: 0 } } : undefined
      }
    >
      {children}
    </Tag>
  );
}
