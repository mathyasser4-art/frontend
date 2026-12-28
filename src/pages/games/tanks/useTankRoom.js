import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findFreeRoom, joinGameRoom } from '../../../realtime/gameRoom';
import { MAX_TANKS, TANK_COLORS } from './arena';

/**
 * The room of a tank battle with up to four players.
 *
 *   player → join { id, name, color }, leave { id }
 *   host   → roster { players }, full { id }, start { players, difficulty }, close
 *   all    → state, fire, defeated (handed on to the arena)
 */
const HOST_ANSWERS_WITHIN_MS = 5000;
/** The wish of the player, or another colour when somebody has it already. */
const freeColor = (players, wanted) => {
  const isFree = (color) => !players.some((player) => player.color === color);
  return isFree(wanted) ? wanted : TANK_COLORS.find(isFree);
};

const NO_ROOM = { role: null, code: '', status: 'idle', players: [] };

const useTankRoom = ({ me, onStart, onBattleEvent }) => {
  const [room, show] = useState(NO_ROOM);
  const roomNow = useRef(NO_ROOM);
  const connection = useRef(null);
  const waitTimer = useRef(null);
  const latest = useRef({});
  latest.current = { me, onStart, onBattleEvent };

  const change = useCallback((patch) => {
    roomNow.current = { ...roomNow.current, ...patch };
    show(roomNow.current);
  }, []);

  const send = useCallback((event, data = {}) => connection.current?.send(event, data), []);

  const disconnect = useCallback(() => {
    clearTimeout(waitTimer.current);
    connection.current?.leave();
    connection.current = null;
  }, []);

  const leave = useCallback(() => {
    if (!connection.current) return;
    if (roomNow.current.role === 'host') send('close');
    else send('leave', { id: latest.current.me.id });
    disconnect();
    change(NO_ROOM);
  }, [change, disconnect, send]);

  useEffect(() => {
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [leave]);

  const sendRoster = useCallback(
    () => send('roster', { players: roomNow.current.players }),
    [send],
  );

  const listen = useCallback(
    (code) => {
      connection.current = joinGameRoom(`tanks-${code}`)
        .on('state', (data) => latest.current.onBattleEvent('state', data))
        .on('fire', (data) => latest.current.onBattleEvent('fire', data))
        .on('defeated', (data) => latest.current.onBattleEvent('defeated', data))
        .on('leave', ({ id }) => {
          change({ players: roomNow.current.players.filter((player) => player.id !== id) });
          latest.current.onBattleEvent('defeated', { id });
          if (roomNow.current.role === 'host') sendRoster();
        });
      return connection.current;
    },
    [change, sendRoster],
  );

  const host = useCallback(async () => {
    disconnect();
    change({ ...NO_ROOM, role: 'host', status: 'connecting' });
    const code = await findFreeRoom('tanks');
    if (roomNow.current.role !== 'host') return;
    change({ code, status: 'open', players: [latest.current.me] });
    listen(code)
      .on('join', ({ id, name, color }) => {
        const { players } = roomNow.current;
        if (!players.some((player) => player.id === id)) {
          if (players.length >= MAX_TANKS) {
            send('full', { id });
            return;
          }
          change({ players: [...players, { id, name, color: freeColor(players, color) }] });
        }
        sendRoster();
      })
      .onOpen(sendRoster);
  }, [change, disconnect, listen, send, sendRoster]);

  const join = useCallback(
    (code) => {
      disconnect();
      change({ ...NO_ROOM, role: 'guest', code, status: 'connecting' });
      waitTimer.current = setTimeout(() => {
        if (roomNow.current.status === 'connecting') change({ status: 'notFound' });
      }, HOST_ANSWERS_WITHIN_MS);
      listen(code)
        .on('roster', ({ players }) => change({ status: 'open', players }))
        .on('full', ({ id }) => {
          if (id !== latest.current.me.id) return;
          disconnect();
          change({ ...NO_ROOM, status: 'full' });
        })
        .on('start', (battle) => latest.current.onStart(battle))
        // The host has gone. A battle that is under way goes on without him.
        .on('close', () => {
          const [hostPlayer, ...others] = roomNow.current.players;
          change({ status: 'closed', players: others });
          if (hostPlayer) latest.current.onBattleEvent('defeated', { id: hostPlayer.id });
        })
        .onOpen(() => send('join', latest.current.me));
    },
    [change, disconnect, listen, send],
  );

  const start = useCallback(
    (difficulty) => {
      const battle = { players: roomNow.current.players, difficulty };
      send('start', battle);
      latest.current.onStart(battle);
    },
    [send],
  );

  return useMemo(
    () => ({ ...room, host, join, start, leave, send }),
    [room, host, join, start, leave, send],
  );
};

export default useTankRoom;
