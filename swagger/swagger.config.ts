// SwaggerModule: 用來生成 Swagger JSON 並掛載 Swagger UI
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
// NestJS 應用程式的介面，用於傳入 app 實例
import { INestApplication } from '@nestjs/common';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('NestJS API')
    .setDescription('NestJS API Documentation')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'access-token', // This is the key to be used in @ApiBearerAuth() decorator
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  console.log(`Swagger UI available at http://localhost:3000/api`);
  SwaggerModule.setup('api', app, document);
}
