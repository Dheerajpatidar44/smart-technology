"use client";
import React, { createContext, useContext, useEffect, useState } from 'react';

interface PushNotificationContextType {
  permission: NotificationPermission;
  requestPermission: () => Promise<void>;
  sendNotification: (title: string, options?: NotificationOptions) => void;
}

const PushNotificationContext = createContext<PushNotificationContextType>({
  permission: 'default',
  requestPermission: async () => {},
  sendNotification: () => {}
});

export const usePushNotification = () => useContext(PushNotificationContext);

export function PushNotificationProvider({ children }: { children: React.ReactNode }) {
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return;
    }

    const result = await Notification.requestPermission();
    setPermission(result);
  };

  const sendNotification = (title: string, options?: NotificationOptions) => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options
      });
    }
  };

  return (
    <PushNotificationContext.Provider value={{ permission, requestPermission, sendNotification }}>
      {children}
    </PushNotificationContext.Provider>
  );
}
