
namespace ДоставкаПро;

public static class OrderService
{
    public static bool CanOrder(
        int stockQuantity,
        int requestedQuantity)
    {
        return requestedQuantity > 0 &&
               stockQuantity >= requestedQuantity;
    }
}
