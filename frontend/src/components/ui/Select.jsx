import React, { forwardRef } from 'react';
import clsx from 'clsx';
import styles from './Select.module.css';
import { Label } from './Input';

const Select = forwardRef(({ className, error, options = [], ...props }, ref) => {
  return (
    <div className={styles.selectWrapper}>
      <select
        className={clsx(
          styles.select,
          error && styles.error,
          className
        )}
        ref={ref}
        {...props}
      >
        {options.map((opt, i) => (
          <option key={i} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <span className={styles.errorMessage}>{error}</span>
      )}
    </div>
  );
});

Select.displayName = 'Select';

export { Select };
