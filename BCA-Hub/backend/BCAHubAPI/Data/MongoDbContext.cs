using BCAHubAPI.Configurations;
using BCAHubAPI.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace BCAHubAPI.Data;

public class MongoDbContext
{
    private readonly IMongoDatabase _database;

    public MongoDbContext(IOptions<MongoDbSettings> settings)
    {
        var clientSettings = MongoClientSettings.FromConnectionString(settings.Value.ConnectionString);
        clientSettings.MinConnectionPoolSize = 1;
        clientSettings.MaxConnectionPoolSize = 20;
        clientSettings.ConnectTimeout = TimeSpan.FromSeconds(10);
        clientSettings.ServerSelectionTimeout = TimeSpan.FromSeconds(10);

        var client = new MongoClient(clientSettings);
        _database = client.GetDatabase(settings.Value.DatabaseName);
    }

    public IMongoCollection<User> Users =>
        _database.GetCollection<User>("Users");

    public IMongoCollection<NoteItem> Notes =>
        _database.GetCollection<NoteItem>("Notes");

    public IMongoCollection<QuizItem> Quizzes =>
        _database.GetCollection<QuizItem>("Quizzes");

    public async Task EnsureIndexesAsync()
    {
        var emailIndex = new CreateIndexModel<User>(
            Builders<User>.IndexKeys.Ascending(u => u.Email),
            new CreateIndexOptions { Name = "idx_users_email_unique", Unique = true });

        await Users.Indexes.CreateOneAsync(emailIndex);

        var notesIndex = new CreateIndexModel<NoteItem>(
            Builders<NoteItem>.IndexKeys
                .Descending(n => n.IsPublished)
                .Ascending(n => n.Semester)
                .Descending(n => n.UpdatedAt),
            new CreateIndexOptions { Name = "idx_notes_pub_sem_updated" });

        await Notes.Indexes.CreateOneAsync(notesIndex);

        var quizIndex = new CreateIndexModel<QuizItem>(
            Builders<QuizItem>.IndexKeys
                .Descending(q => q.IsPublished)
                .Descending(q => q.IsDaily)
                .Descending(q => q.UpdatedAt),
            new CreateIndexOptions { Name = "idx_quizzes_pub_daily_updated" });

        await Quizzes.Indexes.CreateOneAsync(quizIndex);
    }
}
