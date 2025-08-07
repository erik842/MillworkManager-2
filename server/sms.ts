import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

let twilioClient: twilio.Twilio | null = null;

// Initialize Twilio client only if credentials are available
if (accountSid && authToken && twilioPhoneNumber) {
  twilioClient = twilio(accountSid, authToken);
}

export interface SMSNotification {
  phoneNumber: string;
  message: string;
}

export async function sendSMS(to: string, body: string): Promise<boolean> {
  if (!twilioClient || !twilioPhoneNumber) {
    console.log('Twilio not configured, skipping SMS notification');
    return false;
  }

  try {
    await twilioClient.messages.create({
      body,
      from: twilioPhoneNumber,
      to
    });
    console.log(`SMS sent successfully to ${to}`);
    return true;
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return false;
  }
}

export async function sendBulkSMS(notifications: SMSNotification[]): Promise<{ success: number; failed: number }> {
  if (!twilioClient) {
    console.log('Twilio not configured, skipping bulk SMS notifications');
    return { success: 0, failed: notifications.length };
  }

  let success = 0;
  let failed = 0;

  for (const notification of notifications) {
    const sent = await sendSMS(notification.phoneNumber, notification.message);
    if (sent) {
      success++;
    } else {
      failed++;
    }
  }

  return { success, failed };
}

export function formatJobMessage(jobName: string, authorName: string, messageType: string, messagePreview: string): string {
  const typeEmoji = messageType === 'urgent' ? '🚨' : 
                   messageType === 'issue' ? '⚠️' : 
                   messageType === 'update' ? '📢' : '💬';
  
  const preview = messagePreview.length > 50 ? messagePreview.substring(0, 47) + '...' : messagePreview;
  
  return `${typeEmoji} New message in #${jobName.toLowerCase().replace(/[^a-z0-9]/g, '-')}\n\n${authorName}: ${preview}\n\nOpen MillworkPro to view full conversation`;
}