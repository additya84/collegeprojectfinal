using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace BCAHubAPI.Models;

public class QuizQuestionItem
{
    [BsonElement("question")]
    public string Question { get; set; } = string.Empty;

    [BsonElement("options")]
    public List<string> Options { get; set; } = new();

    [BsonElement("answer")]
    public int Answer { get; set; } = 0;
}

public class QuizItem
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("title")]
    public string Title { get; set; } = string.Empty;

    [BsonElement("semester")]
    public int Semester { get; set; } = 1;

    [BsonElement("subject")]
    public string Subject { get; set; } = string.Empty;

    [BsonElement("difficulty")]
    public string Difficulty { get; set; } = "Daily";

    [BsonElement("timeSeconds")]
    public int TimeSeconds { get; set; } = 600;

    [BsonElement("isDaily")]
    public bool IsDaily { get; set; } = false;

    [BsonElement("quizDate")]
    public string QuizDate { get; set; } = string.Empty;

    [BsonElement("isPublished")]
    public bool IsPublished { get; set; } = true;

    [BsonElement("questions")]
    public List<QuizQuestionItem> Questions { get; set; } = new();

    [BsonElement("createdBy")]
    public string CreatedBy { get; set; } = string.Empty;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updatedAt")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
