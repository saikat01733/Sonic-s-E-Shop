import { GameItem } from '@/lib/types';

export interface ResolvedCheckoutField {
  id: string;
  type: 'text' | 'email' | 'password' | 'tel';
  label: string;
  label_bn: string;
  placeholder: string;
  placeholder_bn: string;
  required: boolean;
}

const WHATSAPP_FIELD: ResolvedCheckoutField = {
  id: 'whatsapp',
  type: 'tel',
  label: 'Your WhatsApp Number (Optional)',
  label_bn: 'আপনার হোয়াটসঅ্যাপ নম্বর (ঐচ্ছিক)',
  placeholder: 'e.g. 017XXXXXXXX (Optional)',
  placeholder_bn: 'যেমন: 017XXXXXXXX (ঐচ্ছিক)',
  required: false,
};

/**
 * Resolve uniform Step 1 Account Information fields for any game catalog entry.
 * Always guarantees required gamer credentials and a required customer WhatsApp number.
 */
export function resolveCheckoutFields(game: Partial<GameItem> | null | undefined): ResolvedCheckoutField[] {
  const id = (game?.id || '').toLowerCase();

  if (id === 'pubg') {
    return [
      {
        id: 'uid',
        type: 'text',
        label: 'Player ID / UID',
        label_bn: 'প্লেয়ার আইডি (UID)',
        placeholder: 'e.g. 5123456789',
        placeholder_bn: 'আপনার ইন-গেম প্লেয়ার আইডি (UID) দিন',
        required: true,
      },
      WHATSAPP_FIELD,
    ];
  }

  if (id === 'roblox') {
    return [
      {
        id: 'username',
        type: 'text',
        label: 'Roblox Username',
        label_bn: 'রোব্লক্স ইউজারনেম',
        placeholder: 'e.g. RobloxGamer2026',
        placeholder_bn: 'আপনার রোব্লক্স ইউজারনেম দিন',
        required: true,
      },
      WHATSAPP_FIELD,
    ];
  }

  if (id === 'efootball' || game?.product_type === 'login_purchase') {
    return [
      {
        id: 'email',
        type: 'text',
        label: 'Konami ID / Email',
        label_bn: 'কোনামি আইডি / ইমেইল',
        placeholder: 'example@gmail.com or Konami ID',
        placeholder_bn: 'কোনামি আইডি / ইমেইল দিন',
        required: true,
      },
      {
        id: 'password',
        type: 'password',
        label: 'Konami Password',
        label_bn: 'কোনামি পাসওয়ার্ড',
        placeholder: 'Enter account password',
        placeholder_bn: 'কোনামি পাসওয়ার্ড দিন',
        required: true,
      },
      WHATSAPP_FIELD,
    ];
  }

  // Custom games created via Admin CMS
  const configured = Array.isArray(game?.custom_fields) && game.custom_fields.length > 0
    ? game.custom_fields
    : [];

  const mapped: ResolvedCheckoutField[] = configured
    .filter(f => f && f.id && f.type !== 'device_selector')
    .map(f => {
      const isWa = f.id.toLowerCase() === 'whatsapp';
      return {
        id: f.id,
        type: f.type === 'email' || f.type === 'password' || f.type === 'tel' ? f.type : 'text',
        label: isWa ? WHATSAPP_FIELD.label : (f.label || f.id),
        label_bn: isWa ? WHATSAPP_FIELD.label_bn : (f.label_bn || f.label || f.id),
        placeholder: isWa ? WHATSAPP_FIELD.placeholder : (f.placeholder || `Enter ${f.label || f.id}`),
        placeholder_bn: isWa ? WHATSAPP_FIELD.placeholder_bn : (f.placeholder || `${f.label_bn || f.label || f.id} দিন`),
        required: isWa ? false : f.required !== false,
      };
    });

  if (mapped.length === 0) {
    mapped.push({
      id: 'player_id',
      type: 'text',
      label: 'Player ID / Account ID',
      label_bn: 'প্লেয়ার আইডি / একাউন্ট আইডি',
      placeholder: 'Enter your Player ID or Username',
      placeholder_bn: 'আপনার প্লেয়ার আইডি বা ইউজারনেম দিন',
      required: true,
    });
  }

  if (!mapped.some(f => f.id.toLowerCase() === 'whatsapp')) {
    mapped.push(WHATSAPP_FIELD);
  }

  return mapped;
}

/**
 * Validate submitted Step 1 Account Information against a game's required fields.
 * Used identically on both Client Checkout and Server POST /api/orders.
 */
export function validateAccountFields(
  game: Partial<GameItem> | null | undefined,
  rawCustomData: Record<string, any> | null | undefined
): {
  valid: boolean;
  missingFields: string[];
  fieldErrors: Record<string, string>;
  normalizedCustomData: Record<string, string>;
} {
  const fields = resolveCheckoutFields(game);
  const input = rawCustomData && typeof rawCustomData === 'object' ? rawCustomData : {};
  const normalizedCustomData: Record<string, string> = {};
  const fieldErrors: Record<string, string> = {};
  const missingFields: string[] = [];

  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined && v !== null) {
      const str = String(v).trim();
      if (str !== '') normalizedCustomData[k] = str;
    }
  }

  for (const field of fields) {
    const rawVal = normalizedCustomData[field.id] || '';
    if (field.required && !rawVal) {
      missingFields.push(field.label);
      fieldErrors[field.id] = `${field.label} is required`;
      continue;
    }

    if (!rawVal) continue;

    if (field.id === 'whatsapp' || field.type === 'tel') {
      const digitsOnly = rawVal.replace(/\D/g, '');
      const isValidBd = /^(?:88)?01[3-9]\d{8}$/.test(digitsOnly);
      const isValidIntl = digitsOnly.length >= 10 && digitsOnly.length <= 15;
      if (!isValidBd && !isValidIntl) {
        missingFields.push(field.label);
        fieldErrors[field.id] = 'Enter a valid WhatsApp number (e.g. 017XXXXXXXX)';
      }
    } else if (field.id === 'uid' || field.id === 'player_id') {
      if (rawVal.length < 4) {
        missingFields.push(field.label);
        fieldErrors[field.id] = `${field.label} must be at least 4 characters`;
      }
    } else if (field.id === 'email' || field.type === 'email') {
      if (rawVal.length < 4) {
        missingFields.push(field.label);
        fieldErrors[field.id] = 'Enter a valid Konami ID or Email';
      }
    } else if (field.id === 'password' || field.type === 'password') {
      if (rawVal.length < 4) {
        missingFields.push(field.label);
        fieldErrors[field.id] = 'Enter your account password';
      }
    } else if (rawVal.length < 2) {
      missingFields.push(field.label);
      fieldErrors[field.id] = `${field.label} is too short`;
    }
  }

  return {
    valid: missingFields.length === 0,
    missingFields,
    fieldErrors,
    normalizedCustomData,
  };
}
