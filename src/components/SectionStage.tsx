import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface SectionStageProps {
  id: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Full-viewport (100svh) editorial stage with pure scroll-linked opacity & micro-scale
 * (zero opposing Y transform so transitions never feel jittery or bouncy).
 */
export const SectionStage: React.FC<SectionStageProps> = ({ id, children, footer }) => {
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const opacity = useTransform(scrollYProgress, [0.06, 0.28, 0.74, 0.94], [0.18, 1, 1, 0.2]);
  const scale = useTransform(scrollYProgress, [0.06, 0.28, 0.74, 0.94], [0.988, 1, 1, 0.99]);

  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip"
    >
      <div className="flex flex-1 items-center py-24 sm:py-28">
        <motion.div
          style={{ opacity, scale }}
          className="w-full will-change-transform"
        >
          {children}
        </motion.div>
      </div>
      {footer && (
        <div className="relative z-20 sm:pointer-events-auto sm:absolute sm:inset-x-0 sm:bottom-0">
          {footer}
        </div>
      )}
    </section>
  );
};
