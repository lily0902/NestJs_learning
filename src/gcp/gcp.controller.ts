import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { GcpService } from './gcp.service';
import { CreateGcpDto } from './dto/create-gcp.dto';
import { UpdateGcpDto } from './dto/update-gcp.dto';

@Controller('gcp')
export class GcpController {
  constructor(private readonly gcpService: GcpService) {}

  @Post()
  create(@Body() createGcpDto: CreateGcpDto) {
    return this.gcpService.create(createGcpDto);
  }

  @Get()
  findAll() {
    return this.gcpService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gcpService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateGcpDto: UpdateGcpDto) {
    return this.gcpService.update(+id, updateGcpDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.gcpService.remove(+id);
  }
}
