using BCAHubAPI.Data;
using BCAHubAPI.Models;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;

namespace BCAHubAPI.Controllers;

[ApiController]
[Route("api/content")]
public class ContentController : ControllerBase
{
    private readonly MongoDbContext _context;

    public ContentController(MongoDbContext context)
    {
        _context = context;
    }

    [HttpGet("notes")]
    public async Task<IActionResult> GetPublishedNotes([FromQuery] int? semester = null, [FromQuery] string? subject = null)
    {
        var filter = Builders<NoteItem>.Filter.Eq(n => n.IsPublished, true);
        if (semester.HasValue && semester.Value >= 1 && semester.Value <= 6)
        {
            filter &= Builders<NoteItem>.Filter.Eq(n => n.Semester, semester.Value);
        }

        var notes = await _context.Notes
            .Find(filter)
            .SortByDescending(n => n.UpdatedAt)
            .ToListAsync();

        if (!string.IsNullOrWhiteSpace(subject))
        {
            var term = subject.Trim().ToLowerInvariant();
            notes = notes.Where(n => (n.Subject ?? string.Empty).ToLowerInvariant().Contains(term)).ToList();
        }

        return Ok(new
        {
            notes = notes.Select(n => new
            {
                n.Id,
                n.Title,
                n.Semester,
                n.Subject,
                n.Unit,
                n.Description,
                n.FileUrl,
                n.UpdatedAt
            })
        });
    }

    [HttpGet("quizzes")]
    public async Task<IActionResult> GetPublishedQuizzes([FromQuery] int? semester = null)
    {
        var filter = Builders<QuizItem>.Filter.Eq(q => q.IsPublished, true);
        if (semester.HasValue && semester.Value >= 1 && semester.Value <= 6)
        {
            filter &= Builders<QuizItem>.Filter.Eq(q => q.Semester, semester.Value);
        }

        var quizzes = await _context.Quizzes
            .Find(filter)
            .SortByDescending(q => q.IsDaily)
            .ThenByDescending(q => q.UpdatedAt)
            .ToListAsync();

        return Ok(new
        {
            quizzes = quizzes.Select(q => new
            {
                q.Id,
                q.Title,
                q.Semester,
                q.Subject,
                q.Difficulty,
                q.TimeSeconds,
                q.IsDaily,
                q.QuizDate,
                questionCount = q.Questions.Count,
                q.UpdatedAt
            })
        });
    }

    [HttpGet("quizzes/daily")]
    public async Task<IActionResult> GetDailyQuiz()
    {
        var quiz = await _context.Quizzes
            .Find(q => q.IsPublished && q.IsDaily)
            .SortByDescending(q => q.QuizDate)
            .ThenByDescending(q => q.UpdatedAt)
            .FirstOrDefaultAsync();

        if (quiz == null)
        {
            return NotFound(new { message = "No daily quiz published yet" });
        }

        return Ok(new
        {
            quiz = new
            {
                quiz.Id,
                quiz.Title,
                quiz.Semester,
                quiz.Subject,
                quiz.Difficulty,
                quiz.TimeSeconds,
                quiz.QuizDate,
                questionCount = quiz.Questions.Count,
                quiz.UpdatedAt
            }
        });
    }

    [HttpGet("quizzes/{id}/questions")]
    public async Task<IActionResult> GetQuizQuestions(string id)
    {
        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid quiz ID" });

        var quiz = await _context.Quizzes
            .Find(q => q.Id == id && q.IsPublished)
            .FirstOrDefaultAsync();

        if (quiz == null)
            return NotFound(new { message = "Quiz not found" });

        var payload = quiz.Questions.Select(q => new
        {
            question = q.Question,
            options = q.Options,
            answer = q.Answer
        });

        return Ok(payload);
    }
}
