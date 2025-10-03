// src/data-source.ts
import { DataSource } from 'typeorm';
import { User } from './user/entities/user.entity';
import { Bookmark } from './bookmark/entities/bookmark.entity';

export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASS || 'postgres',
  database: process.env.DATABASE_NAME || 'postgres',
  entities: [User, Bookmark],
  migrations: ['dist/migrations/*{.ts,.js}'],
  extra: {
    timezone: 'Asia/Taipei',
  },
});
