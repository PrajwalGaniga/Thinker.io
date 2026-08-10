import React, { forwardRef } from 'react';
import clsx from 'clsx';
import styles from './Button.module.css';
import { motion } from 'framer-motion';

const Button = forwardRef(({ 
  className, 
  variant = 'primary', 
  size = 'md', 
  isLoading, 
  children, 
  disabled,
  asChild,
  ...props 
}, ref) => {
  const Comp = asChild ? motion.div : motion.button;
  
  return (
    <Comp
      ref={ref}
      className={clsx(
        styles.button,
        styles[variant],
        styles[size],
        className
      )}
      disabled={disabled || isLoading}
      whileTap={{ scale: 0.98 }}
      {...props}
    >
      {isLoading && (
        <span className={clsx(styles.spinner, 'animate-spin')} />
      )}
      {children}
    </Comp>
  );
});

Button.displayName = 'Button';

export { Button };
