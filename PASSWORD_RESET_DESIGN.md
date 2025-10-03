# 忘記密碼和重設密碼功能設計

## 概述
這是一個安全且完整的忘記密碼和重設密碼功能實現，遵循 OWASP 安全最佳實踐。

## 功能流程

### 1. 忘記密碼流程 (`/auth/forgot-password`)

**請求:**
```json
POST /auth/forgot-password
{
  "email": "user@example.com"
}
```

**處理邏輯:**
1. 接收用戶郵箱地址
2. 查找用戶是否存在（安全考量：即使用戶不存在也返回成功消息）
3. 生成 JWT 重置 token（包含用戶 ID、郵箱、類型標識）
4. 將重置 token 存儲到 Redis，設置 15 分鐘過期時間
5. 返回成功消息（開發環境返回 token，生產環境應通過郵件發送）

**響應:**
```json
{
  "message": "Password reset token generated successfully",
  "resetToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "900 seconds",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 2. 重設密碼流程 (`/auth/reset-password`)

**請求:**
```json
POST /auth/reset-password
{
  "email": "user@example.com",
  "newPassword": "newSecurePassword123",
  "resetToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**處理邏輯:**
1. 驗證重置 token 是否有效且未過期
2. 查找用戶是否存在
3. 使用 argon2 生成新密碼的 hash
4. 更新數據庫中的用戶密碼
5. 刪除使用過的重置 token
6. 可選：使該用戶的所有現有 token 失效

**響應:**
```json
{
  "message": "Password reset successfully",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 安全特性

### 1. Token 安全性
- **JWT Token**: 使用 JWT 格式，包含用戶 ID、郵箱、類型標識和時間戳
- **短過期時間**: 重置 token 僅 15 分鐘有效
- **一次性使用**: 使用後立即刪除，防止重複使用
- **Redis 存儲**: 在 Redis 中存儲 token 進行驗證

### 2. 密碼安全
- **argon2 哈希**: 使用 argon2 算法對新密碼進行哈希
- **密碼長度驗證**: 最少 8 個字符
- **強制重新登入**: 可選功能，使所有現有會話失效

### 3. 隱私保護
- **用戶枚舉保護**: 即使用戶不存在也返回成功消息
- **統一響應格式**: 不洩露系統內部信息

### 4. 會話管理
- **Token 失效**: 可選功能，重設密碼後使所有現有 token 失效
- **黑名單機制**: 使用 Redis 存儲失效時間戳

## 文件結構

```
src/auth/
├── dto/
│   ├── forgot-pwd.dto.ts     # 忘記密碼請求 DTO
│   ├── reset-pwd.dto.ts      # 重設密碼請求 DTO
│   └── index.ts              # DTO 導出文件
├── auth.service.ts           # 業務邏輯實現
└── auth.controllers.ts       # HTTP 端點

src/redis/
└── redis.service.ts          # Redis 操作服務
```

## Redis 存儲結構

- `reset_token:{email}`: 存儲重置 token，15 分鐘過期
- `user_token_invalidation:{userId}`: 存儲用戶 token 失效時間戳

## 使用建議

### 開發環境
- 重置 token 會在響應中返回，便於測試

### 生產環境
- 應該集成郵件服務（如 SendGrid、AWS SES）
- 重置 token 不應該在 API 響應中返回
- 應該發送包含重置鏈接的郵件給用戶

### 前端集成
```typescript
// 忘記密碼
const forgotPassword = async (email: string) => {
  const response = await fetch('/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  return response.json();
};

// 重設密碼
const resetPassword = async (email: string, newPassword: string, resetToken: string) => {
  const response = await fetch('/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, newPassword, resetToken })
  });
  return response.json();
};
```

## 安全考慮

1. **Rate Limiting**: 建議添加請求頻率限制
2. **郵件驗證**: 生產環境必須通過郵件發送重置鏈接
3. **日誌記錄**: 記錄所有密碼重設嘗試
4. **監控告警**: 監控異常的重置請求
5. **HTTPS**: 必須使用 HTTPS 傳輸
6. **輸入驗證**: 使用 DTO 進行嚴格的輸入驗證

## 擴展功能

1. **郵件服務集成**: 集成專業郵件服務
2. **SMS 驗證**: 添加短信驗證選項
3. **多因素認證**: 結合 2FA 進行額外驗證
4. **審計日誌**: 詳細的操作審計日誌
5. **自定義過期時間**: 可配置的 token 過期時間
