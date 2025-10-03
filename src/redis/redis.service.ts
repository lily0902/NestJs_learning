import { Injectable } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService {
  private client: RedisClientType;

  constructor() {
    this.client = createClient({
      url: 'redis://localhost:6379',
      password: 'admin@localhost',
    }) as RedisClientType;

    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    this.client.connect().catch((err) => {
      console.error('Redis Connection Error:', err);
    });
  }

  async addToBlacklist(token: string, expiresIn: number) {
    try {
      await this.client.setEx(`blacklist:${token}`, expiresIn, 'true');
    } catch (error) {
      console.error('Failed to add token to blacklist:', error);
      throw error;
    }
  }

  async isBlacklisted(token: string): Promise<boolean> {
    try {
      const result = await this.client.get(`blacklist:${token}`);
      return result === 'true';
    } catch (error) {
      console.error('Failed to check blacklist:', error);
      return false; // 如果 Redis 出錯，允許 token 通過（fail-open）
    }
  }

  // 重置密碼相關方法
  async setResetToken(
    email: string,
    token: string,
    expiresIn: number,
  ): Promise<void> {
    try {
      await this.client.setEx(`reset_token:${email}`, expiresIn, token);
    } catch (error) {
      console.error('Failed to set reset token:', error);
      throw error;
    }
  }

  async validateResetToken(email: string, token: string): Promise<boolean> {
    try {
      const storedToken = await this.client.get(`reset_token:${email}`);
      return storedToken === token;
    } catch (error) {
      console.error('Failed to validate reset token:', error);
      return false;
    }
  }

  async deleteResetToken(email: string): Promise<void> {
    try {
      await this.client.del(`reset_token:${email}`);
    } catch (error) {
      console.error('Failed to delete reset token:', error);
      throw error;
    }
  }

  async setValue(key: string, value: string, expiresIn: number): Promise<void> {
    try {
      if (expiresIn === 0) {
        // 永久存儲
        await this.client.set(key, value);
      } else {
        // 帶過期時間存儲
        await this.client.setEx(key, expiresIn, value);
      }
    } catch (error) {
      console.error('Failed to set value:', error);
      throw error;
    }
  }
}
