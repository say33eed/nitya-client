'use client';

import { Leaf, Wallet, Truck, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import styles from './why-choose.module.css';

const benefits = [
  {
    icon: Leaf,
    title: 'Fresh & quality products',
    description: 'Fresh groceries for your everyday table.',
  },
  {
    icon: Wallet,
    title: 'Affordable prices',
    description: 'More value for your everyday essentials.',
  },
  {
    icon: Truck,
    title: 'Fast home delivery',
    description: 'Your groceries, delivered to your doorstep.',
  },
  { icon: ShieldCheck, title: 'Secure payments', description: 'Shop and pay with confidence.' },
];

export function WhyChoose() {
  const reduced = useReducedMotion();
  return (
    <section className={styles.section} aria-labelledby="why-choose-title">
      <header className={styles.heading}>
        <p className={styles.kicker}>THE NITYA DIFFERENCE</p>
        <h2 id="why-choose-title">Why choose nitya?</h2>
        <p className={styles.description}>Everyday needs, simplified.</p>
      </header>
      <div className={styles.grid}>
        {benefits.map(({ icon: Icon, title, description }, index) => (
          <motion.article
            key={title}
            className={styles.card}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: reduced ? 0 : 0.28, delay: reduced ? 0 : index * 0.06 }}
          >
            <span className={styles.icon}>
              <Icon size={26} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p className={styles.description}>{description}</p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
