import React, { forwardRef } from 'react';
import clsx from 'clsx';
import styles from './Badge.module.css';

const Badge = forwardRef(({ className, variant = 'default', children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={clsx(
        styles.badge,
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

Badge.displayName = 'Badge';

export { Badge };
