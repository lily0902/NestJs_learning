import { Injectable } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService {
  private client: RedisClientType;

  // Initialize Redis client
  // set connection parameters
  // handle connection errors
  // connect to Redis server
  constructor() {
    this.client = createClient({
      url: 'redis://localhost:6379',
      password: 'admin@localhost',
    });

    // on: Listen for events
    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    this.client.connect().catch((err) => {
      console.error('Redis Connection Error:', err);
    });
  }

  // add token to blacklist
  // set key with expiration
  // key format: blacklist:<token>
  // value: 'true'
  // expiresIn: seconds until expiration
  async addToBlacklist(token: string, expiresIn: number) {
    try {
      await this.client.setEx(`blacklist:${token}`, expiresIn, 'true');
    } catch (error) {
      console.error('Failed to add token to blacklist:', error);
      throw error;
    }
  }

  // check if token is blacklisted
  // get key from Redis
  // return true if exists, false otherwise
  async isBlacklisted(token: string): Promise<boolean> {
    try {
      const result = await this.client.get(`blacklist:${token}`);
      return result === 'true';
    } catch (error) {
      console.error('Failed to check blacklist:', error);
      return false; // 如果 Redis 出錯，允許 token 通過（fail-open）
    }
  }

  // set reset token with expiration
  // key format: reset_token:<email>
  // value: token
  // expiresIn: seconds until expiration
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

  // validate reset token for email
  async validateResetToken(email: string, token: string): Promise<boolean> {
    try {
      const storedToken = await this.client.get(`reset_token:${email}`);
      return storedToken === token;
    } catch (error) {
      console.error('Failed to validate reset token:', error);
      return false;
    }
  }

  // delete reset token after use
  async deleteResetToken(email: string): Promise<void> {
    try {
      await this.client.del(`reset_token:${email}`);
    } catch (error) {
      console.error('Failed to delete reset token:', error);
      throw error;
    }
  }

  // generic method to set key-value with expiration
  async setValue(key: string, value: string, expiresIn: number): Promise<void> {
    try {
      // If expiresIn is 0, set without expiration
      if (expiresIn === 0) {
        await this.client.set(key, value);
      } else {
        // Set with expiration
        await this.client.setEx(key, expiresIn, value);
      }
    } catch (error) {
      console.error('Failed to set value:', error);
      throw error;
    }
  }
}
