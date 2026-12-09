using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using DostavkaPro.Contracts;
using Xunit;

namespace DostavkaPro.Tests;

public sealed class RoleAccessTests : IClassFixture<ApiWebFactory>
{
    private const string CustomerEmail = "customer@dostavkapro.ru";
    private const string CustomerPassword = "Customer123!";
    private const string EmployeeEmail = "admin@dostavkapro.ru";
    private const string EmployeePassword = "Admin123!";
    private const string CourierEmail = "courier@dostavkapro.ru";
    private const string CourierPassword = "Courier123!";

    private readonly ApiWebFactory _factory;

    public RoleAccessTests(ApiWebFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Catalog_IsPublic()
    {
        using var client = _factory.CreateClient();

        var products = await client.GetAsync("/api/products?pageSize=5");
        var categories = await client.GetAsync("/api/categories");

        Assert.Equal(HttpStatusCode.OK, products.StatusCode);
        Assert.Equal(HttpStatusCode.OK, categories.StatusCode);
    }

    [Fact]
    public async Task AdminEndpoints_RequireAuthenticationAndEmployeeRole()
    {
        using var anonymous = _factory.CreateClient();
        var anonymousResponse = await anonymous.GetAsync("/api/admin/stats");
        Assert.Equal(HttpStatusCode.Unauthorized, anonymousResponse.StatusCode);

        using var customer = await CreateAuthorizedClientAsync(CustomerEmail, CustomerPassword);
        var customerResponse = await customer.GetAsync("/api/admin/stats");
        Assert.Equal(HttpStatusCode.Forbidden, customerResponse.StatusCode);

        using var employee = await CreateAuthorizedClientAsync(EmployeeEmail, EmployeePassword);
        var employeeResponse = await employee.GetAsync("/api/admin/stats");
        Assert.Equal(HttpStatusCode.OK, employeeResponse.StatusCode);
    }

    [Fact]
    public async Task OnlyCustomerCanCreateOrder()
    {
        using var employee = await CreateAuthorizedClientAsync(EmployeeEmail, EmployeePassword);
        var body = new
        {
            deliveryAddress = "Москва, ул. Тестовая, 1",
            items = new[] { new { productId = 1, quantity = 1 } }
        };

        var response = await employee.PostAsJsonAsync("/api/orders", body);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Customer_CannotReadAnotherCustomerOrder()
    {
        var email = $"other-{Guid.NewGuid():N}@example.com";

        using var anonymous = _factory.CreateClient();
        var register = await anonymous.PostAsJsonAsync("/api/auth/register", new
        {
            email,
            password = "Test123!",
            fullName = "Другой Покупатель"
        });
        var auth = await register.Content.ReadFromJsonAsync<AuthResponse>();

        using var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", auth!.Token);

        var response = await client.GetAsync("/api/orders/1");
        var myOrders = await client.GetFromJsonAsync<List<OrderDto>>("/api/orders/my");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.NotNull(myOrders);
        Assert.Empty(myOrders!);
    }

    [Fact]
    public async Task Courier_CanReadOnlyOwnAssignments()
    {
        using var courier = await CreateAuthorizedClientAsync(CourierEmail, CourierPassword);
        using var customer = await CreateAuthorizedClientAsync(CustomerEmail, CustomerPassword);

        var courierResponse = await courier.GetAsync("/api/courier/assignments");
        var customerResponse = await customer.GetAsync("/api/courier/assignments");

        Assert.Equal(HttpStatusCode.OK, courierResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, customerResponse.StatusCode);

        var assignments = await courierResponse.Content
            .ReadFromJsonAsync<CourierAssignmentsDto>();

        Assert.NotNull(assignments);
        Assert.Contains(assignments!.Active, order => order.Id == 3);
    }

    [Fact]
    public async Task Customer_SeesOnlyOwnOrders()
    {
        using var customer = await CreateAuthorizedClientAsync(CustomerEmail, CustomerPassword);
        var orders = await customer.GetFromJsonAsync<List<OrderDto>>("/api/orders/my");

        Assert.NotNull(orders);
        Assert.Equal(5, orders!.Count);
        Assert.All(orders, order => Assert.Equal(1, order.CustomerId));
    }

    [Fact]
    public async Task Login_WithWrongPassword_ReturnsUnauthorized()
    {
        using var client = _factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email = CustomerEmail,
            password = "WrongPassword!"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<MessageResponse>();
        Assert.Contains("Неверный", payload!.Message);
    }

    private async Task<HttpClient> CreateAuthorizedClientAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();

        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", auth!.Token);

        return client;
    }
}
