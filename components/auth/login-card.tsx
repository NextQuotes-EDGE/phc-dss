"use client";

import { motion } from "framer-motion";

export function LoginCard({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
      className="rounded-xl bg-surface-container-low p-6 shadow-md lg:bg-surface-container-lowest lg:p-8"
    >
      <div className="mb-6">
        <h2 className="font-headline-lg text-on-surface">Welcome back</h2>
        <p className="mt-1 font-body-sm text-on-surface-variant">
          Sign in to continue to clinical tools.
        </p>
      </div>
      {children}
    </motion.div>
  );
}