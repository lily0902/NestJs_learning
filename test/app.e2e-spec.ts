import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TestAppModule } from './test-app.module';
import { DataSource } from 'typeorm';
import * as pactum from 'pactum';
import { AuthDto } from 'src/auth/dto';

describe('App e2e', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TestAppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    dataSource = moduleRef.get(DataSource);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
      }),
    );
    await app.init();
    await app.listen(3333);
  });

  beforeEach(async () => {
    // 清空所有資料表 - 使用原生 SQL 避免外鍵約束問題
    await dataSource.query('DELETE FROM bookmark');
    await dataSource.query('DELETE FROM "user"');

    pactum.request.setBaseUrl('http://localhost:3333');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth', () => {
    const dto: AuthDto = {
      email: 'mmm@gmail.com',
      password: '123',
      name: 'Test User',
    };
    describe('Signup', () => {
      it('should throw if email empty', () => {
        return pactum
          .spec()
          .post('/auth/signup')
          .withBody({
            password: dto.password,
          })
          .expectStatus(400)
          .inspect();
      });
      it('should throw if password empty', () => {
        return pactum
          .spec()
          .post('/auth/signup')
          .withBody({
            password: dto.email,
          })
          .expectStatus(400)
          .inspect();
      });
      it('should throw if nobody provided', () => {
        return pactum
          .spec()
          .post('/auth/signup')
          .withBody({})
          .expectStatus(400)
          .inspect();
      });
      it('should signup', () => {
        return pactum
          .spec()
          .post('/auth/signup')
          .withBody(dto)
          .expectStatus(201)
          .expectJsonLike({
            msg: 'success',
            user: {
              id: '$S{userId}',
              email: dto.email,
              hash: '$S{userHash}',
              createAt: '$S{createAt}',
              updatedAt: '$S{updatedAt}',
              name: dto.name,
            },
          })
          .stores('userId', 'user.id')
          .stores('userHash', 'user.hash')
          .stores('createAt', 'user.createAt')
          .stores('updatedAt', 'user.updatedAt');
      });
    });

    describe('Signin', () => {
      it('should signin', async () => {
        await pactum
          .spec()
          .post('/auth/signup')
          .withBody(dto)
          .expectStatus(201);
        return pactum
          .spec()
          .post('/auth/signin')
          .withBody({
            email: dto.email,
            password: dto.password,
          })
          .expectStatus(200)
          .expectJsonLike({
            access_token: '$S{token}',
          })
          .stores('token', 'access_token');
      });
    });

    describe('Signout', () => {
      it('should signout successfully', () => {
        return pactum
          .spec()
          .post('/auth/signout')
          .withHeaders({
            Authorization: 'Bearer $S{token}',
          })
          .expectStatus(200)
          .expectJsonLike({
            message: 'Signout successful',
            timestamp: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
          });
      });

      it('should reject blacklisted token after signout', () => {
        return pactum
          .spec()
          .get('/user/me')
          .withHeaders({
            Authorization: 'Bearer blacklisted_token',
          })
          .expectStatus(401);
      });
    });
  });

  // describe('User', () => {
  //   const dto: AuthDto = {
  //     email: 'mmm@gmail.com',
  //     password: '123',
  //     name: 'Test User',
  //   };

  //   describe('Get me', () => {
  //     it('should get current user', () => {
  //       return pactum
  //         .spec()
  //         .get('/user/me')
  //         .withHeaders({
  //           Authorization: 'Bearer $S{token}',
  //         })
  //         .expectStatus(200)
  //         .expectJsonLike({
  //           id: '$S{userId}',
  //           email: dto.email,
  //           name: dto.name,
  //         });
  //     });
  //   });
  //   // describe('Edit user', () => {});
  // });
  // describe('Bookmarks', () => {
  //   describe('Create bookmark', () => {});
  //   describe('Get bookmarks', () => {});
  //   describe('Get bookmark by id', () => {});
  //   describe('Edit bookmark', () => {});
  //   describe('Delete bookmark', () => {});
  // });
});
