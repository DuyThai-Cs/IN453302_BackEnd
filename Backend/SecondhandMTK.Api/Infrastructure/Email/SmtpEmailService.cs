using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using MtkApi.Application.Abstractions;

namespace MtkApi.Infrastructure.Email;

public sealed class SmtpEmailService(IConfiguration cfg) : IEmailService
{
    public async Task SendAsync(string to, string subject, string htmlBody)
    {
        var s = cfg.GetSection("Smtp");
        var user = s["User"]?.Trim();
        var pass = s["AppPassword"]?.Replace(" ", "").Trim();
        if (string.IsNullOrEmpty(user) || string.IsNullOrEmpty(pass)
            || user.Contains("your_gmail") || pass.StartsWith("xxxx"))
            throw new InvalidOperationException("Chưa điền Smtp:User / Smtp:AppPassword trong appsettings.json");

        var host = s["Host"] ?? "smtp.gmail.com";
        var port = int.Parse(s["Port"] ?? "587");

        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(s["FromName"] ?? "Secondhand MTK", user));
        msg.To.Add(MailboxAddress.Parse(to));
        msg.Subject = subject;
        msg.Body = new BodyBuilder { HtmlBody = htmlBody }.ToMessageBody();

        using var client = new SmtpClient();
        await client.ConnectAsync(host, port, port == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls);
        await client.AuthenticateAsync(user, pass);
        await client.SendAsync(msg);
        await client.DisconnectAsync(true);
    }
}
