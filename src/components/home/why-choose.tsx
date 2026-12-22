'use client';

import { Leaf, Wallet, Truck, ShieldCheck } from 'lucide-react';
import { Reveal } from '@/components/reveal';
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
  return (
    <section className={styles.section} aria-labelledby="why-choose-title">
      <Reveal as="header" className={styles.heading}>
        <p className={styles.kicker}>THE NITYA DIFFERENCE</p>
        <h2 id="why-choose-title">Why choose nitya?</h2>
        <p className={styles.description}>Everyday needs, simplified.</p>
      </Reveal>
      <div className={styles.grid}>
        {benefits.map(({ icon: Icon, title, description }, index) => (
          <Reveal as="article" key={title} className={styles.card} index={index}>
            <span className={styles.icon}>
              <Icon size={26} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p className={styles.description}>{description}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
