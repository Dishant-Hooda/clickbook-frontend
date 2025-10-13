import { useState, useEffect } from 'react';

interface UseScrollTriggerOptions {
  threshold?: number;
  delay?: number;
  once?: boolean;
}

export const useScrollTrigger = (options: UseScrollTriggerOptions = {}) => {
  const { threshold = 500, delay = 3000, once = true } = options;
  const [isTriggered, setIsTriggered] = useState(false);
  const [hasTriggered, setHasTriggered] = useState(false);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let scrollTimeout: NodeJS.Timeout;

    const handleScroll = () => {
      // Clear any existing timeout
      clearTimeout(scrollTimeout);
      
      // Only trigger if user hasn't triggered before (when once = true)
      if (once && hasTriggered) return;
      
      const scrollY = window.scrollY;
      
      if (scrollY > threshold) {
        // Set a delay before showing the modal
        scrollTimeout = setTimeout(() => {
          setIsTriggered(true);
          if (once) setHasTriggered(true);
        }, delay);
      }
    };

    // Add scroll listener
    window.addEventListener('scroll', handleScroll);
    
    // Also trigger after some time even without scrolling
    timeoutId = setTimeout(() => {
      if (!hasTriggered || !once) {
        setIsTriggered(true);
        if (once) setHasTriggered(true);
      }
    }, delay + 2000);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timeoutId);
      clearTimeout(scrollTimeout);
    };
  }, [threshold, delay, once, hasTriggered]);

  const dismiss = () => {
    setIsTriggered(false);
  };

  return { isTriggered, dismiss };
};