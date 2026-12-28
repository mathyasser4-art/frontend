import { useEffect, useRef, useState } from 'react';
import live from './liveClient';

/**
 * Follows a channel while the component is on screen. The newest handlers are
 * always used, without following again. Pass no channel to follow nothing.
 */
export const useLive = (channel, handlers) => {
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    if (!channel) return undefined;
    const room = live.follow(channel, {
      onEvent: (event, data) => latest.current.onEvent?.(event, data),
      onOpen: (info) => latest.current.onOpen?.(info),
      onRefused: () => latest.current.onRefused?.(),
    });
    return room.stop;
  }, [channel]);
};

/** True while the live connection is up. */
export const useLiveStatus = () => {
  const [isOnline, setIsOnline] = useState(live.isReady);
  useEffect(() => {
    const stop = live.onStatus(setIsOnline);
    return () => {
      stop();
    };
  }, []);
  return isOnline;
};
