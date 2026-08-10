import React, { useEffect, useRef } from 'react';
import malpracticeService from '../services/malpracticeService';

const ExamIntegrityMonitor = ({ 
  attemptId, 
  currentQuestionId, 
  currentQuestionNumber, 
  examActive,
  onMalpracticeDetected 
}) => {
  const lastEventTime = useRef(0);

  useEffect(() => {
    if (!examActive || !attemptId || !currentQuestionId) return;

    const handleMalpractice = async (eventType) => {
      const now = Date.now();
      if (now - lastEventTime.current < 2000) return; // debounce
      lastEventTime.current = now;
      
      try {
        const response = await malpracticeService.recordMalpractice(
          attemptId, 
          eventType, 
          currentQuestionId, 
          currentQuestionNumber
        );
        onMalpracticeDetected(response);
      } catch (err) {
        console.error("Failed to record malpractice", err);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleMalpractice('tab_switch');
      }
    };

    const handleBlur = () => {
      // Need to make sure we don't count duplicate blur/visibility events
      handleMalpractice('window_blur');
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        handleMalpractice('fullscreen_exit');
      }
    };

    const preventAction = (e, eventType) => {
      e.preventDefault();
      handleMalpractice(eventType);
    };

    const handleCopy = (e) => preventAction(e, 'copy');
    const handleCut = (e) => preventAction(e, 'cut');
    const handlePaste = (e) => preventAction(e, 'paste');
    const handleContextMenu = (e) => preventAction(e, 'context_menu');

    const handleKeyDown = (e) => {
      // Prevent F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U, Ctrl+S, Ctrl+P, Ctrl+C, Ctrl+V, Ctrl+X
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U' || e.key === 's' || e.key === 'S' || e.key === 'p' || e.key === 'P' || e.key === 'a' || e.key === 'A'))
      ) {
        preventAction(e, 'keyboard_shortcut');
      }
      
      // Detect screenshot shortcuts
      if (
        e.key === 'PrintScreen' || 
        (e.metaKey && e.shiftKey && (e.key === 's' || e.key === 'S'))
      ) {
        preventAction(e, 'screenshot');
      }
    };

    const handleKeyUp = (e) => {
       if (e.key === 'PrintScreen') {
          preventAction(e, 'screenshot');
       }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [examActive, attemptId, currentQuestionId, currentQuestionNumber, onMalpracticeDetected]);

  return null; // Invisible component
};

export default ExamIntegrityMonitor;
