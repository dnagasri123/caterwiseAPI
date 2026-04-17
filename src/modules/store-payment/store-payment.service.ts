import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as crypto from 'crypto';
import { EmailService } from '../../common/services/email.service';
import { ConfigService } from '@nestjs/config';
import { InvoiceService } from '../../common/services/invoice.service';
import { AdminNotificationsService } from '../admin-notifications/admin-notifications.service';

@Injectable()
export class StorePaymentService {
  private readonly logger = new Logger(StorePaymentService.name);

  constructor(
    private dataSource: DataSource,
    private emailService: EmailService,
    private configService: ConfigService,
    private invoiceService: InvoiceService,
    private adminNotificationsService: AdminNotificationsService,
  ) { }

  /**
   * Handle payment callback
   */
  async handleCallback(body: any, query: any): Promise<any> {
    // Placeholder for new payment gateway callback
    this.logger.log('Payment callback received', { body, query });
    return { success: true };
  }






  /**
   * Generate redirect HTML
   */
  private generateRedirectHtml(url: string, title: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="refresh" content="0;url=${url}">
  <title>${title}</title>
</head>
<body>
  <p>${title}. Redirecting...</p>
  <script>window.location.href = "${url}";</script>
</body>
</html>
    `;
  }

  /**
   * Generate error HTML
   */
  private generateErrorHtml(message: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Error</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 800px; margin: 50px auto; padding: 20px; }
    .card { background: white; border-radius: 8px; padding: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .card-body { text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="card-body">
        <p>${message}</p>
      </div>
    </div>
  </div>
</body>
</html>
    `;
  }





  /**
   * Send payment confirmation email
   */
  private async sendPaymentConfirmationEmail(orderId: number, order: any): Promise<void> {
    try {
      const customerName = order.customer_order_name ||
        `${order.firstname || ''} ${order.lastname || ''}`.trim() ||
        'Customer';

      const toEmail = order.customer_order_email || order.email;
      if (!toEmail) return;

      const orderTotal = parseFloat(order.order_total || 0);

      // Generate PDF Invoice
      let pdfBuffer: Buffer | null = null;
      try {
        pdfBuffer = await this.invoiceService.getInvoicePDF(orderId);
      } catch (invoiceError) {
        this.logger.error("Failed to generate invoice PDF for payment email:", invoiceError);
      }

      const companyName = this.configService.get<string>('COMPANY_NAME') || 'Caterwise';
      const contactNumber = this.configService.get<string>('COMPANY_PHONE') || '1300 827 286';
      
      const frontendUrl = this.configService.get<string>('STORE_PORTAL_URL') ||
        this.configService.get<string>('FRONTEND_URL') ||
        'http://localhost:3000';

      // Generate auth token for invoice view
      const authToken = crypto
        .createHash('sha1')
        .update(`${customerName}|${customerName}|${orderId}|${orderTotal}`)
        .digest('hex');

      const invoiceUrl = `${frontendUrl}/orders/${orderId}/invoice?auth=${authToken}`;

      const logoAttachment = this.emailService.getLogoAttachment();
      const attachments: any[] = logoAttachment ? [logoAttachment] : [];
      
      if (pdfBuffer) {
        attachments.push({
          filename: `tax-invoice-${orderId}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        });
      }

      const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 0 auto; background-color: #fff; padding: 20px; }
    .header { background-color: #ffffff; color: #E03A3E; padding: 20px; text-align: center; border-bottom: 3px solid #E03A3E; }
    .logo { max-width: 200px; height: auto; }
    .content { padding: 20px; }
    .order-details { background-color: #f9f9f9; padding: 15px; margin: 15px 0; border-radius: 5px; }
    .order-info { margin: 10px 0; }
    .order-info strong { display: inline-block; width: 150px; }
    .cta-button { display: inline-block; padding: 12px 24px; background-color: #E03A3E; color: white !important; text-decoration: none; border-radius: 5px; margin: 10px 5px; font-weight: bold; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .payment-badge { display: inline-block; padding: 5px 15px; background-color: #E03A3E; color: white; border-radius: 20px; font-weight: bold; margin-bottom: 10px; }
  </style>
</head>
<body>
  <div style="display: none; max-height: 0px; overflow: hidden; mso-hide: all;" aria-hidden="true">
    Thank you for your order! Your payment has been successfully processed for order #${orderId}.
  </div>
  <div class="container">
    <div class="header">
      ${logoAttachment ? '<img src="cid:logo" alt="Caterwise Logo" class="logo">' : `<h1>${companyName}</h1>`}
      <h2>Caterwise - Order Confirmation #${orderId}</h2>
    </div>
    <div class="content">
      <p>Dear ${customerName},</p>
      <div class="payment-badge">Payment Received</div>  
      <p>Thank you for your order! Your payment has been successfully processed, and your order is now being prepared.</p>
      
      <div class="order-details">
        <h3>Order Details</h3>
        <div class="order-info"><strong>Order Number:</strong> #${orderId}</div>
        <div class="order-info"><strong>Order Total:</strong> $${orderTotal.toFixed(2)}</div>
        <div class="order-info"><strong>GST:</strong> Included in total</div>
        ${order.delivery_date_time ? `<div class="order-info"><strong>Delivery Date:</strong> ${new Date(order.delivery_date_time).toLocaleDateString()}</div>` : ''}
        ${order.delivery_address ? `<div class="order-info"><strong>Delivery Address:</strong> ${order.delivery_address}</div>` : ''}
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${invoiceUrl}" class="cta-button">View Tax Invoice</a>
      </div>

      <p>A copy of your tax invoice is also attached to this email for your records.</p>
      
      <p>If you have any questions about your order, please don't hesitate to contact us at ${contactNumber}.</p>
      
      <p>Thank you for choosing ${companyName}!</p>

      <br>
      <p>Warm regards,<br>The ${companyName} Team</p>
    </div>
    <div class="footer">
      <p>If you have any questions, please contact us.</p>
      <p>&copy; ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
      `;

      await this.emailService.sendEmail({
        to: toEmail,
        subject: `Order Confirmation #${orderId} - ${companyName}`,
        html: emailHtml,
        attachments: attachments,
      });

      // Send a separate, admin-specific notification email with the same PDF attachment and direct download link
      await this.sendAdminOrderAlert(orderId, order, pdfBuffer, invoiceUrl);

      this.logger.log(`Order/Payment confirmation email sent to ${toEmail} for order #${orderId}`);

    } catch (emailError) {
      this.logger.error("Failed to send payment confirmation email:", emailError);
    }
  }

  /**
   * Send a dedicated notification to the admin about a new paid order
   */
  private async sendAdminOrderAlert(orderId: number, order: any, pdfBuffer?: Buffer | null, invoiceUrl?: string): Promise<void> {
    try {
      const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
      if (!adminEmail) return;

      const customerName = order.customer_order_name ||
        `${order.firstname || ''} ${order.lastname || ''}`.trim() ||
        'Customer';

      const orderTotal = parseFloat(order.order_total || 0);
      const companyName = this.configService.get<string>('COMPANY_NAME') || 'Caterwise';
      const adminUrl = this.configService.get<string>('ADMIN_PORTAL_URL') || 'https://admin.caterwise.com.au';
      const orderUrl = `${adminUrl}/orders/${orderId}`;

      const logoAttachment = this.emailService.getLogoAttachment();

      const adminEmailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #fce4e4; }
    .container { max-width: 600px; margin: 20px auto; background-color: #fff; padding: 20px; border: 1px solid #e03a3e; border-radius: 8px; }
    .header { background-color: #ffffff; color: #E03A3E; padding: 10px; text-align: center; border-bottom: 2px solid #E03A3E; }
    .logo { max-width: 150px; height: auto; }
    .content { padding: 20px; }
    .alert-header { color: #E03A3E; font-size: 20px; font-weight: bold; margin-bottom: 20px; text-align: center; }
    .details-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .details-table td { padding: 10px; border-bottom: 1px solid #eee; }
    .details-table td.label { font-weight: bold; width: 150px; color: #666; }
    .cta-button { display: inline-block; padding: 12px 24px; background-color: #E03A3E; color: white !important; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
    .secondary-button { display: inline-block; padding: 10px 20px; background-color: #f1f1f1; color: #333 !important; text-decoration: none; border-radius: 5px; margin: 10px 0; font-size: 14px; border: 1px solid #ccc; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 11px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      ${logoAttachment ? '<img src="cid:logo" alt="Caterwise Logo" class="logo">' : `<h1>${companyName}</h1>`}
    </div>
    <div class="content">
      <div class="alert-header">NEW ORDER RECEIVED</div>
      <p>Hello Admin,</p>
      <p>A new order has been successfully paid and placed on the storefront.</p>
      
      <table class="details-table">
        <tr>
          <td class="label">Order Number:</td>
          <td><strong>#${orderId}</strong></td>
        </tr>
        <tr>
          <td class="label">Customer:</td>
          <td>${customerName}</td>
        </tr>
        <tr>
          <td class="label">Amount Paid:</td>
          <td>$${orderTotal.toFixed(2)}</td>
        </tr>
        <tr>
          <td class="label">GST:</td>
          <td>Included in total</td>
        </tr>
        <tr>
          <td class="label">Delivery Date:</td>
          <td>${order.delivery_date_time ? new Date(order.delivery_date_time).toLocaleDateString() : 'N/A'}</td>
        </tr>
        <tr>
          <td class="label">Delivery Area:</td>
          <td>${order.delivery_address || 'N/A'}</td>
        </tr>
      </table>

      <div style="text-align: center;">
        <a href="${invoiceUrl || orderUrl}" class="cta-button">View Order Details</a>
      </div>

    </div>
    <div class="footer">
      <p>This is an automated notification from ${companyName} Storefront.</p>
    </div>
  </div>
</body>
</html>
      `;

      const attachments: any[] = logoAttachment ? [logoAttachment] : [];
      
      if (pdfBuffer) {
        attachments.push({
          filename: `invoice-${orderId}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        });
      }

      await this.emailService.sendEmail({
        to: adminEmail,
        subject: `🚨 [NEW ORDER] #${orderId} - ${customerName}`,
        html: adminEmailHtml,
        attachments: attachments,
      });

    } catch (adminEmailError) {
      this.logger.error("Failed to send admin order alert email:", adminEmailError);
    }
  }
}
