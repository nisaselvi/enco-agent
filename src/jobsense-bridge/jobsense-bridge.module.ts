import { Module } from '@nestjs/common';
import { JobsenseBridgeService } from './jobsense-bridge.service';

@Module({
  providers: [JobsenseBridgeService],
  exports: [JobsenseBridgeService],
})
export class JobsenseBridgeModule {}
