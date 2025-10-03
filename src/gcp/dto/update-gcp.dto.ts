import { PartialType } from '@nestjs/swagger';
import { CreateGcpDto } from './create-gcp.dto';

export class UpdateGcpDto extends PartialType(CreateGcpDto) {}
