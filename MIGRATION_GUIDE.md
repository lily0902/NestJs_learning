# TypeORM Migration 使用指南

## 概述

本項目已配置 TypeORM 與 PostgreSQL 的連接，並使用 migration 來管理資料庫結構變更。

## 配置說明

### 1. 環境變量配置

創建 `.env` 文件並添加以下配置：

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=postgres

# Application Configuration
NODE_ENV=development
PORT=3000
```

### 2. 資料庫連接

- 使用 Docker Compose 啟動 PostgreSQL：
  ```bash
  docker-compose up -d postgresql
  ```

## Migration 命令

### 基本命令

1. **生成 Migration**（基於實體變更自動生成）：
   ```bash
   npm run migration:generate -- src/migrations/MigrationName
   ```

2. **創建空 Migration**：
   ```bash
   npm run migration:create -- src/migrations/MigrationName
   ```

3. **運行 Migration**：
   ```bash
   npm run migration:run
   ```

4. **回滾 Migration**：
   ```bash
   npm run migration:revert
   ```

5. **同步 Schema**（僅開發環境）：
   ```bash
   npm run schema:sync
   ```

6. **刪除 Schema**（危險操作）：
   ```bash
   npm run schema:drop
   ```

## Migration 文件結構

Migration 文件位於 `src/migrations/` 目錄，每個文件包含：

- `up()`: 執行 migration 的方法
- `down()`: 回滾 migration 的方法
- `name`: migration 的唯一名稱

## 示例 Migration

### 1. 添加字段
```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "phone" character varying`);
}

public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "phone"`);
}
```

### 2. 添加索引
```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE INDEX "IDX_users_email" ON "users" ("email")`);
}

public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_users_email"`);
}
```

### 3. 創建表
```typescript
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        CREATE TABLE "categories" (
            "id" SERIAL NOT NULL,
            "name" character varying NOT NULL,
            "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_categories_id" PRIMARY KEY ("id")
        )
    `);
}

public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "categories"`);
}
```

## 最佳實踐

1. **總是提供 down() 方法**：確保 migration 可以回滾
2. **使用事務**：複雜的 migration 應該包裝在事務中
3. **測試 Migration**：在開發環境中測試 migration 的 up 和 down 方法
4. **命名規範**：使用描述性的 migration 名稱
5. **版本控制**：將 migration 文件提交到版本控制系統

## 注意事項

- 生產環境中 `synchronize` 必須設為 `false`
- 使用 `migrationsRun: true` 自動運行 migration
- 在修改實體後，使用 `migration:generate` 自動生成 migration
- 手動創建的 migration 需要仔細編寫 SQL 語句

## 故障排除

1. **Migration 失敗**：檢查資料庫連接和 SQL 語法
2. **重複 Migration**：確保 migration 名稱唯一
3. **外鍵約束**：注意刪除順序，先刪除外鍵再刪除表
