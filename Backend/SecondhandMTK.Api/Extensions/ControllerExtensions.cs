using Microsoft.AspNetCore.Mvc;
using MtkApi.Domain.Common;

namespace MtkApi.Extensions;

public static class ControllerExtensions
{
    public static int UserId(this ControllerBase controller)
        => int.Parse(controller.User.FindFirst("sub")!.Value);

    public static bool IsAdmin(this ControllerBase controller)
        => controller.User.IsInRole(DomainConstants.RoleAdmin);
}
