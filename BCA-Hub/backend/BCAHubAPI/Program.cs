using System.Security.Claims;
using System.Text;
using BCAHubAPI.Configurations;
using BCAHubAPI.Data;
using BCAHubAPI.Interfaces;
using BCAHubAPI.Models;
using BCAHubAPI.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// Add services to the container
builder.Services.AddControllers();
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod());
});

// MongoDB Settings
builder.Services.Configure<MongoDbSettings>(
    builder.Configuration.GetSection("MongoDbSettings"));

builder.Services.Configure<JwtSettings>(
    builder.Configuration.GetSection("JwtSettings"));

builder.Services.AddSingleton<MongoDbContext>();
builder.Services.AddScoped<IAuthService, AuthService>();

// JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>();
var secretKey = Encoding.UTF8.GetBytes(jwtSettings?.SecretKey ?? string.Empty);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings?.Issuer,
        ValidAudience = jwtSettings?.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(secretKey),
        NameClaimType = ClaimTypes.NameIdentifier,
        RoleClaimType = ClaimTypes.Role
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Configure the HTTP request pipeline
app.UseCors("Frontend");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseExceptionHandler("/error");
    app.UseHsts();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Warm up MongoDB indexes and connection pool + optional admin bootstrap via env vars.
// Never hardcodes credentials in source code.
using (var scope = app.Services.CreateScope())
{
    try
    {
        var db = scope.ServiceProvider.GetRequiredService<MongoDbContext>();
        await db.EnsureIndexesAsync();

        var adminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL")?.Trim().ToLowerInvariant();
        var adminPassword = Environment.GetEnvironmentVariable("ADMIN_PASSWORD")?.Trim();
        if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            var existing = await db.Users.Find(u => u.Email == adminEmail).FirstOrDefaultAsync();
            if (existing == null)
            {
                await db.Users.InsertOneAsync(new User
                {
                    Name = "Administrator",
                    Email = adminEmail,
                    Course = "Admin",
                    Role = "Admin",
                    IsBlocked = false,
                    CreatedAt = DateTime.UtcNow,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword, workFactor: 10)
                });
                app.Logger.LogInformation("Bootstrapped admin account for {Email}", adminEmail);
            }
            else if (existing.Role != "Admin")
            {
                await db.Users.UpdateOneAsync(
                    u => u.Id == existing.Id,
                    Builders<User>.Update.Set(u => u.Role, "Admin").Set(u => u.IsBlocked, false));
                app.Logger.LogInformation("Promoted existing account {Email} to Admin", adminEmail);
            }
        }
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "Skipped startup index/admin initialization");
    }
}

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapGet("/", () => Results.Ok(new { message = "BCA Hub API is running", status = "healthy" }));

app.Run();
