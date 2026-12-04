"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import { REVEAL_DURATION, REVEAL_VIEWPORT, useRevealDelay } from "@/components/motion/scroll-timing";

const EASE = [0.22, 1, 0.36, 1] as const;

type RevealProps = HTMLMotionProps<"div"> & {
  /** Retraso en segundos antes de animar. */
  delay?: number;
  /** Desplazamiento vertical inicial en px. */
  y?: number;
  blur?: boolean;
};

/** Aparición suave (fade + subida + desenfoque) al entrar en pantalla. */
export function Reveal({ delay = 0, y = 24, blur = true, className, children, ...props }: RevealProps) {
  const efectivo = useRevealDelay(delay);
  return (
    <motion.div
      data-reveal
      initial={{ opacity: 0, y, filter: blur ? "blur(8px)" : "blur(0px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: REVEAL_DURATION, delay: efectivo, ease: EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

const groupVariants: Variants = {
  hidden: {},
  show: (stagger: number = 0.06) => ({ transition: { staggerChildren: stagger } }),
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.4, ease: EASE } },
};

/** Contenedor que escalona la aparición de sus `RevealItem`. */
export function RevealGroup({
  stagger = 0.06,
  className,
  children,
  ...props
}: HTMLMotionProps<"div"> & { stagger?: number }) {
  return (
    <motion.div
      variants={groupVariants}
      custom={stagger}
      initial="hidden"
      whileInView="show"
      viewport={REVEAL_VIEWPORT}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({ className, children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div data-reveal variants={itemVariants} className={cn(className)} {...props}>
      {children}
    </motion.div>
  );
}
