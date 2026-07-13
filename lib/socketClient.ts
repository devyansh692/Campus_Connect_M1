"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

let sharedSocket: Socket | null = null;

function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io({
      withCredentials: true, // sends the NextAuth session cookie for auth
      autoConnect: false,
    });
  }
  return sharedSocket;
}

/**
 * Connects to the shared Socket.IO instance for the lifetime of the
 * component and exposes its connection state. The underlying socket is
 * reused across every component that calls this hook, so opening the
 * messages page in two places (e.g. a mini chat + full page) doesn't open
 * duplicate connections.
 */
export function useSocket() {
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket>(getSocket());

  useEffect(() => {
    const socket = socketRef.current;

    const onConnect = () => {
      setConnected(true);
      setError(null);
    };
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err: Error) => {
      setConnected(false);
      setError(err.message || "Couldn't connect");
      console.error("[socket] connect_error:", err.message);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    if (!socket.connected) socket.connect();
    else setConnected(true);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      // Intentionally not calling socket.disconnect() here — the socket is
      // shared, so leaving one page shouldn't kill it for others. It stays
      // open for the session; the browser tab closing cleans it up.
    };
  }, []);

  return { socket: socketRef.current, connected, error };
}