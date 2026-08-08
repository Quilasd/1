import crypto from "crypto";

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface ValidatedTelegramData {
  user: TelegramUser;
  authDate: number;
  hash: string;
  queryId?: string;
}

/**
 * Validate Telegram WebApp init data
 * @see https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function validateTelegramWebAppData(
  initData: string,
  botToken?: string
): ValidatedTelegramData | null {
  const token = botToken || process.env.BOT_TOKEN;
  
  // In development mode without token, allow mock data
  if (!token) {
    console.warn("BOT_TOKEN not set, using development mode");
    return parseTelegramDataUnsafe(initData);
  }
  
  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get("hash");
    
    if (!hash) {
      console.error("No hash in init data");
      return null;
    }
    
    // Remove hash from params for verification
    urlParams.delete("hash");
    
    // Sort params alphabetically and create data check string
    const params: string[] = [];
    urlParams.forEach((value, key) => {
      params.push(`${key}=${value}`);
    });
    params.sort();
    const dataCheckString = params.join("\n");
    
    // Create secret key using HMAC with "WebAppData"
    const secretKey = crypto
      .createHmac("sha256", "WebAppData")
      .update(token)
      .digest();
    
    // Calculate hash
    const calculatedHash = crypto
      .createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");
    
    // Compare hashes
    if (calculatedHash !== hash) {
      console.error("Hash mismatch");
      return null;
    }
    
    // Check auth_date (not older than 24 hours)
    const authDate = parseInt(urlParams.get("auth_date") || "0", 10);
    const now = Math.floor(Date.now() / 1000);
    if (now - authDate > 86400) {
      console.error("Auth date too old");
      return null;
    }
    
    // Parse user data
    const userJson = urlParams.get("user");
    if (!userJson) {
      console.error("No user data");
      return null;
    }
    
    const user: TelegramUser = JSON.parse(userJson);
    
    return {
      user,
      authDate,
      hash,
      queryId: urlParams.get("query_id") || undefined,
    };
  } catch (error) {
    console.error("Error validating Telegram data:", error);
    return null;
  }
}

/**
 * Parse Telegram data without validation (for development)
 */
function parseTelegramDataUnsafe(initData: string): ValidatedTelegramData | null {
  try {
    const urlParams = new URLSearchParams(initData);
    const userJson = urlParams.get("user");
    
    if (!userJson) {
      // Create mock user for development
      return {
        user: {
          id: 123456789,
          first_name: "Dev",
          username: "developer",
        },
        authDate: Math.floor(Date.now() / 1000),
        hash: "dev-hash",
      };
    }
    
    const user: TelegramUser = JSON.parse(userJson);
    return {
      user,
      authDate: parseInt(urlParams.get("auth_date") || "0", 10),
      hash: urlParams.get("hash") || "",
      queryId: urlParams.get("query_id") || undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Extract Telegram init data from request headers
 */
export function extractTelegramData(request: Request): string | null {
  // Check Authorization header
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("tma ")) {
    return authHeader.slice(4);
  }
  
  // Check X-Telegram-Init-Data header
  const telegramHeader = request.headers.get("X-Telegram-Init-Data");
  if (telegramHeader) {
    return telegramHeader;
  }
  
  return null;
}

/**
 * Middleware helper to get authenticated Telegram user
 */
export async function getAuthenticatedUser(
  request: Request
): Promise<TelegramUser | null> {
  const initData = extractTelegramData(request);
  
  if (!initData) {
    // Allow dev access if BOT_TOKEN is not set (development/testing)
    if (!process.env.BOT_TOKEN) {
      return {
        id: 123456789,
        first_name: "Dev",
        username: "developer",
      };
    }
    return null;
  }
  
  const validated = validateTelegramWebAppData(initData);
  return validated?.user || null;
}
