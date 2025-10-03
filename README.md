# NestJS API 專案

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## 📋 專案概述

這是一個基於 NestJS 的 RESTful API 專案，實現了完整的用戶認證系統，包括註冊、登入、登出、忘記密碼、重設密碼等功能。

## 🏗️ 系統架構

### 技術棧
- **後端框架**: NestJS
- **程式語言**: TypeScript
- **運行環境**: Node.js (v16+)
- **資料庫**: PostgreSQL (Docker)
- **快取**: Redis (Docker)
- **ORM**: TypeORM
- **認證**: JWT (JSON Web Tokens)
- **密碼加密**: Argon2
- **驗證**: class-validator
- **類型檢查**: TypeScript 嚴格模式

### 服務架構
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   NestJS API    │    │   PostgreSQL    │    │     Redis       │
│                 │    │                 │    │                 │
│ - Auth Module   │◄──►│ - User Table    │    │ - Token Cache   │
│ - User Module   │    │ - Bookmark Table│    │ - Blacklist     │
│ - Bookmark Module│   │                 │    │ - Reset Tokens  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 快速開始

### 環境需求
- Node.js (v16+)
- Docker & Docker Compose
- npm

### 安裝與運行

```bash
# 1. 安裝依賴
$ npm install

# 2. 啟動資料庫服務 (PostgreSQL + Redis)
$ docker-compose up -d

# 3. 運行資料庫遷移
$ npm run migration:run

# 4. 啟動開發服務器
$ npm run start:dev
```

## 📊 資料庫設定

### PostgreSQL 配置
```yaml
# docker-compose.yml
postgresql:
  container_name: postgresql
  image: bitnami/postgresql:latest
  ports:
    - 5432:5432
  environment:
    - POSTGRESQL_USERNAME=postgres
    - POSTGRESQL_PASSWORD=postgres
    - POSTGRESQL_DATABASE=postgres
    - TZ=Asia/Taipei  # 時區設定
```

### 資料表結構

#### User 表
```sql
CREATE TABLE "user" (
  "id" SERIAL PRIMARY KEY,
  "email" VARCHAR NOT NULL UNIQUE,
  "name" VARCHAR NOT NULL,
  "hash" VARCHAR NOT NULL,  -- 加密後的密碼
  "createAt" TIMESTAMP WITH TIME ZONE DEFAULT now(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

#### Bookmark 表
```sql
CREATE TABLE "bookmark" (
  "id" SERIAL PRIMARY KEY,
  "tittle" VARCHAR NOT NULL,  -- 注意：實際欄位名是 tittle (拼寫錯誤)
  "description" TEXT,
  "link" VARCHAR NOT NULL,
  "userId" INTEGER REFERENCES "user"(id),
  "createAt" TIMESTAMP DEFAULT now(),
  "updatedAt" TIMESTAMP DEFAULT now()
);
```

## 🔐 JWT 設定

### Token 配置
```typescript
// 登入 Token (長期有效)
{
  expiresIn: '7d',  // 7天過期
  secret: process.env.JWT_SECRET
}

// 重設密碼 Token (短期有效)
{
  expiresIn: '15m',  // 15分鐘過期
  secret: process.env.JWT_SECRET
}
```

### JWT Payload 結構
```typescript
// 登入 Token (統一管理在 src/auth/interfaces/)
interface JwtPayload {
  sub: number;      // 用戶 ID (subject)
  email: string;    // 用戶郵箱
  iat: number;      // 發行時間 (issued at)
  exp: number;      // 過期時間 (expiration)
}

// 重設密碼 Token
interface ResetTokenPayload {
  sub: number;      // 用戶 ID
  email: string;    // 用戶郵箱
  type: 'password_reset'; // Token 類型
  iat: number;      // 發行時間
}
```

### Interface 統一管理
```typescript
// src/auth/interfaces/jwt-payload.interface.ts
export interface JwtPayload {
  sub: number;
  email: string;
  iat: number;
  exp: number;
}

// src/auth/interfaces/index.ts
export * from './jwt-payload.interface';

// 使用方式
import { JwtPayload } from 'src/auth/interfaces';
// 或
import * as interfaces from 'src/auth/interfaces';
```

## 🔄 Redis 設定

### Redis 配置
```yaml
# docker-compose.yml
redis:
  container_name: redis
  image: bitnami/redis:latest
  ports:
    - 6379:6379
  environment:
    - REDIS_PASSWORD=admin@localhost
```

### Redis 使用場景

#### 1. Token 黑名單 (登出功能)
```
Key: blacklist:${token}
Value: "true"
TTL: 與 JWT 過期時間同步
```

#### 2. 重設密碼 Token 暫存
```
Key: reset_token:${email}
Value: ${resetToken}
TTL: 15分鐘 (900秒)
```

#### 3. 用戶 Token 失效記錄 (智能過期)
```
Key: user_token_invalidation:${userId}
Value: ${timestamp}
TTL: 8天 (JWT過期時間 + 1天緩衝)
```

## 📡 API 端點與邏輯

### 🔐 認證相關 API

#### 1. 用戶註冊
```http
POST /auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**邏輯流程**:
1. 驗證輸入資料 (email 格式、密碼長度)
2. 檢查 email 是否已存在
3. 使用 Argon2 加密密碼
4. 儲存用戶到資料庫
5. 返回成功訊息

**回應**:
```json
{
  "msg": "success",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "createAt": "2025-01-24T10:00:00.000Z",
    "updatedAt": "2025-01-24T10:00:00.000Z"
  }
}
```

#### 2. 用戶登入
```http
POST /auth/signin
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**邏輯流程**:
1. 驗證輸入資料
2. 根據 email 查找用戶
3. 驗證密碼 (Argon2)
4. 生成 JWT Token (7天過期)
5. 返回 Token

**回應**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### 3. 用戶登出
```http
POST /auth/signout
Authorization: Bearer ${token}
```

**邏輯流程**:
1. 從請求頭提取 JWT Token
2. 驗證 Token 有效性
3. 計算 Token 剩餘過期時間
4. 將 Token 加入 Redis 黑名單 (定時過期)
5. 記錄用戶所有 Token 失效時間 (8天後自動清理)
6. 返回成功訊息

#### 4. 忘記密碼
```http
POST /auth/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**邏輯流程**:
1. 驗證 email 格式
2. 檢查用戶是否存在
3. 生成重設密碼 JWT Token (15分鐘過期)
4. 將 Token 儲存到 Redis (15分鐘 TTL)
5. 返回 Token (開發環境) 或發送郵件 (生產環境)

**回應**:
```json
{
  "message": "Password reset token generated successfully",
  "resetToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "900 seconds",
  "timestamp": "2025-01-24T10:00:00.000Z"
}
```

#### 5. 重設密碼
```http
POST /auth/reset-password
Content-Type: application/json

{
  "email": "user@example.com",
  "newPassword": "newpassword123",
  "resetToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**邏輯流程**:
1. 驗證輸入資料
2. 根據 email 查找用戶
3. 驗證重設 Token 有效性 (JWT + Redis)
4. 使用 Argon2 加密新密碼
5. 更新用戶密碼
6. 刪除 Redis 中的重設 Token
7. 使該用戶所有 Token 失效
8. 返回成功訊息

### 👤 用戶相關 API

#### 6. 獲取當前用戶資訊
```http
GET /user/me
Authorization: Bearer ${token}
```

**邏輯流程**:
1. 從 JWT Token 提取用戶資訊
2. 根據 email 查詢用戶資料
3. 返回用戶資訊

**回應**:
```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "John Doe",
  "createAt": "2025-01-24T10:00:00.000Z",
  "updatedAt": "2025-01-24T10:00:00.000Z"
}
```

## 🔒 安全機制

### 1. 密碼安全
- 使用 Argon2 加密演算法
- 密碼最小長度 8 字元
- 不儲存明文密碼

### 2. Token 安全
- JWT 使用 HMAC SHA256 簽名
- 登入 Token: 7天過期
- 重設密碼 Token: 15分鐘過期
- 登出後 Token 立即失效

### 3. 請求保護
- 使用 AuthGuard 保護需要認證的端點
- 驗證 JWT Token 有效性
- 檢查 Redis 黑名單

### 4. 資料驗證
- 使用 class-validator 驗證輸入
- DTO 層級資料驗證
- 防止 SQL 注入 (TypeORM)

### 5. Redis 記憶體管理
- Token 黑名單設定合理過期時間
- 用戶失效記錄 8 天後自動清理
- 避免永久累積，防止記憶體洩漏

## 🛠️ 開發指令

```bash
# 開發模式
$ npm run start:dev

# 生產模式
$ npm run start:prod

# 建置專案
$ npm run build

# 執行測試
$ npm run test

# 資料庫遷移
$ npm run migration:generate -- --name=MigrationName
$ npm run migration:run
$ npm run migration:revert

# 程式碼檢查
$ npm run lint
$ npm run lint:fix
```

## 📁 專案結構

```
src/
├── auth/                    # 認證模組
│   ├── dto/                # 資料傳輸物件
│   ├── decorator/          # 裝飾器
│   ├── guards/             # 守衛
│   ├── interfaces/         # 統一管理的 Interface
│   │   ├── jwt-payload.interface.ts
│   │   └── index.ts
│   ├── auth.controllers.ts # 認證控制器
│   ├── auth.service.ts     # 認證服務
│   └── auth.module.ts      # 認證模組
├── user/                   # 用戶模組
│   ├── entities/           # 實體定義
│   ├── user.controller.ts  # 用戶控制器
│   ├── user.service.ts     # 用戶服務
│   └── user.module.ts      # 用戶模組
├── bookmark/               # 書籤模組
├── redis/                  # Redis 模組
├── migrations/             # 資料庫遷移
├── data-source.ts          # TypeORM 配置
└── main.ts                 # 應用程式入口
```

## 🔧 環境變數

```env
# 資料庫配置
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=postgres

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=admin@localhost

# JWT 配置
JWT_SECRET=your-secret-key-here
```

## 📝 筆記重點

### 認證流程總結
1. **註冊**: 密碼加密 → 儲存用戶
2. **登入**: 驗證密碼 → 生成 JWT
3. **登出**: Token 加入黑名單 → 記錄失效時間
4. **忘記密碼**: 生成重設 Token → 儲存 Redis
5. **重設密碼**: 驗證 Token → 更新密碼 → 清除重設 Token

### 代碼組織最佳實踐

#### Interface 統一管理
```typescript
// ✅ 統一管理，避免重複定義
// src/auth/interfaces/jwt-payload.interface.ts
export interface JwtPayload {
  sub: number;
  email: string;
  iat: number;
  exp: number;
}

// ✅ 統一導出
// src/auth/interfaces/index.ts
export * from './jwt-payload.interface';

// ✅ 使用方式
import { JwtPayload } from 'src/auth/interfaces';
```

#### TypeScript vs Interface 選擇
- **Interface**: 用於物件結構，支援擴展和繼承
- **Type**: 用於聯合類型、基本類型別名
- **Class**: 用於 DTO，支援裝飾器驗證

#### Redis 記憶體管理策略
```typescript
// ✅ 智能過期策略
const jwtExpirationTime = 7 * 24 * 60 * 60; // 7 天
const bufferTime = 24 * 60 * 60; // 1 天緩衝
const totalExpirationTime = jwtExpirationTime + bufferTime;

// 避免永久累積，自動清理
await redisService.setValue(key, value, totalExpirationTime);
```

**優點**:
- 🧹 **自動清理** - 8 天後自動刪除過期記錄
- 💾 **記憶體節省** - 避免 Redis 記憶體無限增長
- 🔒 **安全性保證** - 1 天緩衝確保 JWT 完全失效
- ⚡ **效能優化** - 減少無效記錄，提升查詢效能

### 安全要點
- JWT 雙重驗證 (JWT + Redis)
- 不同類型 Token 不同過期時間
- 密碼使用 Argon2 加密
- 完整的輸入驗證

### 技術亮點
- **NestJS 模組化架構** - 清晰的模組分離
- **TypeScript 類型安全** - 編譯時錯誤檢查
- **TypeORM 資料庫操作** - 完整的 ORM 功能
- **Redis 智能快取管理** - 自動過期清理，防止記憶體洩漏
- **Docker 容器化部署** - 一致的開發環境
- **Interface 統一管理** - 避免重複定義
- **完整的錯誤處理** - 統一的異常處理機制

---

## 📚 學習資源

- [NestJS 官方文檔](https://docs.nestjs.com)
- [TypeORM 文檔](https://typeorm.io)
- [JWT 官方網站](https://jwt.io)
- [Redis 文檔](https://redis.io/docs)

## 📄 授權

MIT License