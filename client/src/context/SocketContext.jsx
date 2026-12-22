import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { connectSocket, disconnectSocket } from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
      setOnlineUsers([]);
      return;
    }

    const s = connectSocket(token);
    setSocket(s);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onOnlineList = (ids) => setOnlineUsers(Array.isArray(ids) ? ids : []);
    const onPresence = ({ userId, isOnline }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        if (isOnline) next.add(userId);
        else next.delete(userId);
        return [...next];
      });
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('users:online', onOnlineList);
    s.on('user:presence', onPresence);

    if (s.connected) setConnected(true);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('users:online', onOnlineList);
      s.off('user:presence', onPresence);
    };
  }, [isAuthenticated, token]);

  const joinProject = useCallback(
    (projectId) => {
      if (socket && projectId) socket.emit('project:join', projectId);
    },
    [socket]
  );

  const leaveProject = useCallback(
    (projectId) => {
      if (socket && projectId) socket.emit('project:leave', projectId);
    },
    [socket]
  );

  const isUserOnline = useCallback(
    (userId) => onlineUsers.includes(String(userId)),
    [onlineUsers]
  );

  return (
    <SocketContext.Provider
      value={{ socket, connected, onlineUsers, joinProject, leaveProject, isUserOnline }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
