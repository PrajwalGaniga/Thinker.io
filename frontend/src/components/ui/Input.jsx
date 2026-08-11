import React, { forwardRef } from 'react';
import clsx from 'clsx';
import styles from './Input.module.css';

const Input = forwardRef(({ className, type = 'text', label, error, ...props }, ref) => {
  return (
    <div className={styles.inputWrapper}>
      {label && <Label>{label}</Label>}
      <input
        type={type}
        className={clsx(
          styles.input,
          error && styles.error,
          className
        )}
        ref={ref}
        {...props}
      />
      {error && (
        <span className={styles.errorMessage}>{error}</span>
      )}
    </div>
  );
});

Input.displayName = 'Input';

const Label = forwardRef(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={clsx(styles.label, className)}
    {...props}
  />
));

Label.displayName = 'Label';

export { Input, Label };
