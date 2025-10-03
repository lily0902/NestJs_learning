import { Injectable } from '@nestjs/common';
import { CreateGcpDto } from './dto/create-gcp.dto';
import { UpdateGcpDto } from './dto/update-gcp.dto';

@Injectable()
export class GcpService {
  create(createGcpDto: CreateGcpDto) {
    return 'This action adds a new gcp';
  }

  findAll() {
    return `This action returns all gcp`;
  }

  findOne(id: number) {
    return `This action returns a #${id} gcp`;
  }

  update(id: number, updateGcpDto: UpdateGcpDto) {
    return `This action updates a #${id} gcp`;
  }

  remove(id: number) {
    return `This action removes a #${id} gcp`;
  }
}
