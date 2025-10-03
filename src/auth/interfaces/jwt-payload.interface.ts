/**
 * JWT Token 的 Payload 結構
 * 用於定義 JWT 中包含的用戶資訊
 */
export interface JwtPayload {
  sub: number; // 用戶 ID (subject)
  email: string; // 用戶郵箱
  iat: number; // 發行時間 (issued at)
  exp: number; // 過期時間 (expiration)
}

/**
 * 重設密碼 Token 的 Payload 結構
 * 用於忘記密碼功能的重設 token
 */
export interface ResetTokenPayload {
  sub: number; // 用戶 ID
  email: string; // 用戶郵箱
  type: 'password_reset'; // Token 類型
  iat: number; // 發行時間
}
