import React, { useState, useRef } from 'react';
import clsx from 'clsx';
import { MdCloudUpload } from 'react-icons/md';
import styles from './FileDropzone.module.css';

const FileDropzone = ({ onFileSelect, accept = ".csv, .xlsx, .xls" }) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div
      className={clsx(styles.dropzone, isDragActive && styles.active)}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        className={styles.input}
        accept={accept}
        onChange={handleChange}
      />
      <MdCloudUpload size={48} className={styles.icon} />
      <div className={styles.text}>
        {isDragActive ? "Drop the file here..." : "Drag & drop your file here"}
      </div>
      <div className={styles.subtext}>
        or click to browse ({accept})
      </div>
    </div>
  );
};

export { FileDropzone };
