using MtkApi.Domain.Common;
using MtkApi.Domain.Exceptions;

namespace MtkApi.Domain.Entities;

public class QrPayment
{
    public int QrPaymentId { get; set; }
    public int OrderId { get; set; }
    public string QrPayload { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Status { get; set; } = DomainConstants.PaymentPending;
    public DateTime IssuedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? PaidAt { get; set; }

    public static QrPayment Create(int orderId, string payload, decimal amount, DateTime expiresAt, DateTime utcNow)
    {
        if (expiresAt <= utcNow)
            throw new ValidationException("Thời gian hết hạn QR không hợp lệ");

        return new QrPayment
        {
            OrderId = orderId,
            QrPayload = payload,
            Amount = amount,
            Status = DomainConstants.PaymentPending,
            IssuedAt = utcNow,
            ExpiresAt = expiresAt
        };
    }

    public bool IsPaid() => Status == DomainConstants.PaymentPaid;
    public bool IsPending() => Status == DomainConstants.PaymentPending;
    public bool IsExpiredAt(DateTime utcNow) => ExpiresAt < utcNow;

    public void MarkExpired() => Status = DomainConstants.PaymentExpired;
    public void MarkFailed() => Status = DomainConstants.PaymentFailed;

    public void MarkPaid(DateTime utcNow)
    {
        if (!IsPending())
            throw new ConflictException("Mã QR không còn hiệu lực");
        Status = DomainConstants.PaymentPaid;
        PaidAt = utcNow;
    }
}

public class PasswordReset
{
    public int ResetId { get; set; }
    public int UserId { get; set; }
    public string CodeHash { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public int Attempts { get; set; }
    public DateTime CreatedAt { get; set; }

    public bool CanAttempt() => Attempts < DomainConstants.MaxResetAttempts;
}
