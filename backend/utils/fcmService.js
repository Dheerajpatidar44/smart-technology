const admin = require('firebase-admin');

let fcmInitialized = false;

const initializeFCM = () => {
  if (fcmInitialized) return;
  
  try {
    // Check if service account exists
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    
    if (!serviceAccount) {
      console.warn('⚠️ FIREBASE_SERVICE_ACCOUNT not configured. Push notifications disabled.');
      return;
    }

    admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(serviceAccount))
    });
    
    fcmInitialized = true;
    console.log('✅ Firebase Cloud Messaging initialized');
  } catch (error) {
    console.error('❌ FCM initialization failed:', error.message);
  }
};

const sendPushNotification = async (fcmToken, title, body, data = {}) => {
  if (!fcmInitialized) {
    console.log('⚠️ FCM not initialized, skipping push notification');
    return null;
  }

  if (!fcmToken) {
    console.log('⚠️ No FCM token provided');
    return null;
  }

  try {
    // Convert all data values to strings (FCM requirement)
    const stringData = {};
    Object.keys(data).forEach(key => {
      stringData[key] = String(data[key]);
    });
    
    const message = {
  token: fcmToken,

  notification: {
    title: title,
    body: body,
  },

  data: {
    ...stringData,
    click_action: 'FLUTTER_NOTIFICATION_CLICK',
  },

  android: {
    priority: 'high',
    notification: {
      channelId: 'booking_notifications_v1',
      sound: 'booking_sound',
      defaultVibrateTimings: true,
      visibility: 'public',
      notificationCount: 1,
    },
  },

  apns: {
    payload: {
      aps: {
        sound: 'booking_sound.mp3',
        badge: 1,
      },
    },
  },
};

    const response = await admin.messaging().send(message);
    console.log('✅ Push notification sent:', response);
    return response;
  } catch (error) {
    console.error('❌ Push notification failed:', error.message);
    return null;
  }
};

const sendOTPPushNotification = async (fcmToken, otp, otpType = 'start') => {
  const isStart = otpType === 'start';
  const title = isStart ? '🔧 Technician Arrived!' : '✅ Service Completed!';
  const body = isStart 
    ? `Your OTP to start service: ${otp}`
    : `Your OTP to confirm completion: ${otp}`;

  return sendPushNotification(fcmToken, title, body, {
    type: 'otp',
    otp,
    otpType
  });
};

module.exports = {
  initializeFCM,
  sendPushNotification,
  sendOTPPushNotification
};
