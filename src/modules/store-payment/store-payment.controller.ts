import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  Req,
  Res,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { StorePaymentService } from './store-payment.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Store Payment')
@Controller('store/payment')
export class StorePaymentController {
  constructor(
    private readonly storePaymentService: StorePaymentService,
  ) { }



  @Get(':orderId/process')
  @ApiOperation({ summary: 'Process payment - redirects to flow' })
  @ApiParam({ name: 'orderId', type: Number })
  @ApiQuery({ name: 'auth', required: false, type: String })
  @ApiQuery({ name: 'ofrom', required: false, type: String })
  async processPayment(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Query('auth') auth: string,
    @Query('ofrom') ofrom: string = 'backend',
    @Res() res: Response,
  ) {
    // Redirect to frontend payment page
    const frontendUrl = process.env.STORE_PORTAL_URL || process.env.FRONTEND_URL || 'http://localhost:3000';
    let paymentUrl = `${frontendUrl}/payment?order_id=${orderId}`;
    if (auth) {
      paymentUrl += `&auth=${auth}`;
    }
    res.redirect(paymentUrl);
  }


  // Legacy endpoints (kept for backward compatibility with external integrations)
  @Post('callback')
  @ApiOperation({ summary: 'Handle payment callback' })
  async handleCallback(
    @Body() body: any,
    @Query() query: any,
    @Res() res: Response,
  ) {
    const html = await this.storePaymentService.handleCallback(body, query);
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }

  @Get('callback')
  @ApiOperation({ summary: 'Handle payment callback GET' })
  async handleCallbackGet(
    @Query() query: any,
    @Res() res: Response,
  ) {
    const html = await this.storePaymentService.handleCallback({}, query);
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }
}
