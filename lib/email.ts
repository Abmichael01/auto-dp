
import nodemailer from 'nodemailer';
import { prisma } from './db';

interface EmailConfig {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
    secure: boolean;
}

export class EmailService {
    private static async getConfig(): Promise<EmailConfig | null> {
        const settings = await prisma.globalSetting.findMany();
        const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_SECURE'];

        const config: any = {};
        settings.forEach(s => {
            if (keys.includes(s.key)) {
                config[s.key] = s.value;
            }
        });

        const sslEmail = settings.find(s => s.key === 'SSL_EMAIL')?.value;

        // Fallback to SSL_EMAIL if SMTP_USER is not set
        const user = config.SMTP_USER || sslEmail;

        if (!config.SMTP_HOST || !user || !config.SMTP_PASS) {
            return null;
        }

        return {
            host: config.SMTP_HOST,
            port: parseInt(config.SMTP_PORT || '587'),
            user: user,
            pass: config.SMTP_PASS,
            from: config.SMTP_FROM || user,
            secure: config.SMTP_SECURE === 'true'
        };
    }

    private static async getTransporter() {
        const config = await this.getConfig();
        if (!config) return null;

        return nodemailer.createTransport({
            host: config.host,
            port: config.port,
            secure: config.secure,
            auth: {
                user: config.user,
                pass: config.pass,
            },
        });
    }

    static async sendEmail(to: string, subject: string, html: string) {
        try {
            const transporter = await this.getTransporter();
            if (!transporter) {
                console.warn('SMTP not configured, skipping email.');
                return false;
            }

            const config = await this.getConfig();
            await transporter.sendMail({
                from: config?.from,
                to,
                subject,
                html,
            });
            return true;
        } catch (error) {
            console.error('Failed to send email:', error);
            return false;
        }
    }

    static async sendDeploymentSuccess(projectName: string, deploymentId: string, url?: string, recipientEmail?: string): Promise<boolean> {
        if (!recipientEmail) return false;

        const subject = `🚀 Deployment Successful: ${projectName}`;
        const html = `
            <div style="font-family: sans-serif; padding: 20px; background: #f4f4f5;">
                <div style="max-w: 600px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px;">
                    <h2 style="color: #10b981;">Deployment Successful</h2>
                    <p>Your project <strong>${projectName}</strong> has been successfully deployed.</p>
                    <p><strong>Deployment ID:</strong> ${deploymentId}</p>
                    ${url ? `<p><a href="${url}" style="display: inline-block; padding: 10px 20px; background: #2563eb; color: white; text-decoration: none; border-radius: 5px;">View Application</a></p>` : ''}
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
                    <p style="color: #6b7280; font-size: 12px;">Sent by Auto-DP Platform</p>
                </div>
            </div>
        `;
        return await this.sendEmail(recipientEmail, subject, html);
    }

    static async sendDeploymentFailure(projectName: string, deploymentId: string, error: string, recipientEmail?: string): Promise<boolean> {
        if (!recipientEmail) return false;

        const subject = `❌ Deployment Failed: ${projectName}`;
        const html = `
            <div style="font-family: sans-serif; padding: 20px; background: #f4f4f5;">
                <div style="max-w: 600px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px;">
                    <h2 style="color: #ef4444;">Deployment Failed</h2>
                    <p>Your project <strong>${projectName}</strong> failed to deploy.</p>
                    <p><strong>Deployment ID:</strong> ${deploymentId}</p>
                    <div style="background: #fef2f2; color: #b91c1c; padding: 15px; border-radius: 5px; margin: 20px 0; font-family: monospace;">
                        ${error}
                    </div>
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
                    <p style="color: #6b7280; font-size: 12px;">Sent by Auto-DP Platform</p>
                </div>
            </div>
        `;
        return await this.sendEmail(recipientEmail, subject, html);
    }

    static async sendSecurityAlert(details: string, recipientEmail?: string): Promise<boolean> {
        // Fallback to fetching SSL_EMAIL from global settings if no recipient provided (using it as admin email)
        let to = recipientEmail;
        if (!to) {
            const adminEmail = await prisma.globalSetting.findFirst({ where: { key: 'SSL_EMAIL' } });
            to = adminEmail?.value;
        }

        if (!to) return false;

        const subject = `⚠️ Security Alert: Failed Login Attempt`;
        const html = `
            <div style="font-family: sans-serif; padding: 20px; background: #fef2f2;">
                <div style="max-w: 600px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; border: 1px solid #fee2e2;">
                    <h2 style="color: #ef4444;">Security Alert</h2>
                    <p>A suspicious login attempt was detected on your Auto-DP Platform.</p>
                    <div style="background: #f3f4f6; padding: 15px; border-radius: 5px; font-family: monospace;">
                        ${details}
                    </div>
                    <p>If this was not you, please check your server security immediately.</p>
                </div>
            </div>
        `;
        return await this.sendEmail(to, subject, html);
    }
}
