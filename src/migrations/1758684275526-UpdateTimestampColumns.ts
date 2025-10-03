import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateTimestampColumns1758684275526 implements MigrationInterface {
  name = 'UpdateTimestampColumns1758684275526';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bookmark" DROP COLUMN "createAt"`);
    await queryRunner.query(
      `ALTER TABLE "bookmark" ADD "createAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(`ALTER TABLE "bookmark" DROP COLUMN "updatedAt"`);
    await queryRunner.query(
      `ALTER TABLE "bookmark" ADD "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bookmark" DROP COLUMN "updatedAt"`);
    await queryRunner.query(
      `ALTER TABLE "bookmark" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(`ALTER TABLE "bookmark" DROP COLUMN "createAt"`);
    await queryRunner.query(
      `ALTER TABLE "bookmark" ADD "createAt" TIMESTAMP NOT NULL DEFAULT now()`,
    );
  }
}
