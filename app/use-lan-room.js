'use client';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

import { useCallback, useEffect, useRef, useState } from 'react';

const storageKey = 'shinobi-lan-room';

async function requestRoom(payload) {
  const response = await fetch(basePath + '/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(7000),
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}

export function useLanRoom() {
  const [session, setSession] = useState(null);
  const [room, setRoom] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const sessionRef = useRef(null);
  const roomRef = useRef(null);
  const acting = useRef(false);
  const sequence = useRef(0);

  const remember = useCallback((value) => {
    sessionRef.current = value;
    setSession(value);
    try {
      if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
      else sessionStorage.removeItem(storageKey);
    } catch {
      // A room still works when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      if (saved?.code && saved?.token) remember(saved);
    } catch {
      // Ignore missing or malformed stored sessions.
    }
  }, [remember]);

  const commit = useCallback((data) => {
    const previous = roomRef.current;
    if (previous?.code === data.code && previous.game?.revision === data.game?.revision) {
      data.game = previous.game;
    }
    roomRef.current = data;
    setRoom(data);
  }, []);

  const forget = useCallback(() => {
    remember(null);
    roomRef.current = null;
    setRoom(null);
    setConnectionError('');
  }, [remember]);

  useEffect(() => {
    if (!session) return;
    let stopped = false;
    let timer;
    async function poll() {
      const version = sequence.current;
      if (!acting.current) {
        try {
          const data = await requestRoom({ ...session, type: 'state', revision: roomRef.current?.game?.revision });
          if (!stopped && version === sequence.current) {
            commit(data);
            setConnectionError('');
          }
        } catch (failure) {
          if (!stopped && version === sequence.current) {
            if (failure.status === 403 || failure.status === 404) {
              forget();
              setError(failure.message);
            } else {
              setConnectionError('联机暂时中断，正在重试。');
            }
          }
        }
      }
      if (!stopped) timer = setTimeout(poll, 500);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [session, commit, forget]);

  const act = useCallback(async (action) => {
    if (acting.current) return false;
    acting.current = true;
    sequence.current++;
    setBusy(true);
    setError('');
    try {
      const data = await requestRoom({
        ...sessionRef.current, revision: roomRef.current?.game?.revision, ...action,
      });
      if (data.left) forget();
      else {
        if (data.token) remember({ code: data.code, token: data.token });
        commit(data);
      }
      return true;
    } catch (failure) {
      setError(failure.status ? failure.message : '联机请求失败，请重试。');
      if (sessionRef.current && (failure.status === 403 || failure.status === 404)) forget();
      return false;
    } finally {
      acting.current = false;
      setBusy(false);
    }
  }, [commit, forget, remember]);

  return { session, room, busy, error: error || connectionError, act };
}
