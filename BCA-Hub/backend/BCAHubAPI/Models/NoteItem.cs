using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace BCAHubAPI.Models;

public class NoteItem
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

    [BsonElement("unit")]
    public string Unit { get; set; } = "Unit 1";

    [BsonElement("description")]
    public string Description { get; set; } = string.Empty;

    [BsonElement("fileUrl")]
    public string FileUrl { get; set; } = string.Empty;

    [BsonElement("isPublished")]
    public bool IsPublished { get; set; } = true;

    [BsonElement("createdBy")]
    public string CreatedBy { get; set; } = string.Empty;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updatedAt")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
