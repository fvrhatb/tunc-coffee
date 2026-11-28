import type { Transition, Variants } from 'motion/react'
export const categorySpring: Transition = { type: 'spring', stiffness: 320, damping: 32 }
export const panelVariants: Variants = {
  initial: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0, transition: { duration: .26, ease: [0.22, 1, 0.36, 1] } },
}
export const feedbackVariants: Variants = {
  initial: { opacity: 0, y: 4 }, visible: { opacity: 1, y: 0 }, exit: { opacity: 0 },
}
