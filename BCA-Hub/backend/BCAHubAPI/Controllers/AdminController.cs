using System.Security.Claims;
using BCAHubAPI.Data;
using BCAHubAPI.DTOs;
using BCAHubAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;

namespace BCAHubAPI.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "AdminOnly")]
public class AdminController : ControllerBase
{
    private readonly MongoDbContext _context;

    public AdminController(MongoDbContext context)
    {
        _context = context;
    }

    private async Task<User?> VerifyActiveAdminAsync()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId) || !ObjectId.TryParse(userId, out _))
        {
            return null;
        }

        var admin = await _context.Users
            .Find(u => u.Id == userId)
            .Project(u => new User
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Role = u.Role,
                IsBlocked = u.IsBlocked
            })
            .FirstOrDefaultAsync();
        if (admin == null || admin.IsBlocked || !string.Equals(admin.Role, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        return admin;
    }

    private static bool IsSafeUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        var trimmed = url.Trim();
        if (trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ||
            trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }
        // Allow relative asset paths like assets/notes-pdf/... or ../assets/...
        if (trimmed.Contains(':')) return false;
        return true;
    }

    private static List<QuizQuestionItem> SanitizeQuestions(List<QuizQuestionDto>? input)
    {
        var result = new List<QuizQuestionItem>();
        if (input == null) return result;

        foreach (var q in input)
        {
            var text = (q.Question ?? string.Empty).Trim();
            var options = (q.Options ?? new List<string>())
                .Select(o => (o ?? string.Empty).Trim())
                .Where(o => o.Length > 0)
                .ToList();

            if (string.IsNullOrWhiteSpace(text) || options.Count < 2) continue;
            var answer = q.Answer >= 0 && q.Answer < options.Count ? q.Answer : 0;

            result.Add(new QuizQuestionItem
            {
                Question = text,
                Options = options,
                Answer = answer
            });
        }

        return result;
    }

    // ---------- Session verification ----------
    [HttpGet("me")]
    public async Task<IActionResult> GetAdminMe()
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        return Ok(new
        {
            admin = new
            {
                admin.Id,
                admin.Name,
                admin.Email,
                admin.Role
            }
        });
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        var totalUsers = await _context.Users.CountDocumentsAsync(_ => true);
        var blockedUsers = await _context.Users.CountDocumentsAsync(u => u.IsBlocked);
        var totalNotes = await _context.Notes.CountDocumentsAsync(_ => true);
        var publishedNotes = await _context.Notes.CountDocumentsAsync(n => n.IsPublished);
        var totalQuizzes = await _context.Quizzes.CountDocumentsAsync(_ => true);
        var dailyQuizzes = await _context.Quizzes.CountDocumentsAsync(q => q.IsDaily && q.IsPublished);

        return Ok(new
        {
            totalUsers,
            blockedUsers,
            totalNotes,
            publishedNotes,
            totalQuizzes,
            dailyQuizzes
        });
    }

    // ---------- Students Management ----------
    [HttpGet("students")]
    public async Task<IActionResult> GetStudents([FromQuery] string? search = null, [FromQuery] string? semester = null)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        var users = await _context.Users
            .Find(_ => true)
            .Project(u => new User
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                RollNumber = u.RollNumber,
                Semester = u.Semester,
                College = u.College,
                Course = u.Course,
                Progress = u.Progress,
                QuizScore = u.QuizScore,
                CompletedCourses = u.CompletedCourses,
                Role = u.Role,
                IsBlocked = u.IsBlocked,
                CreatedAt = u.CreatedAt
            })
            .SortByDescending(u => u.CreatedAt)
            .ToListAsync();

        IEnumerable<User> filtered = users;
        if (!string.IsNullOrWhiteSpace(semester))
        {
            var sem = semester.Trim();
            filtered = filtered.Where(u => string.Equals(u.Semester, sem, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            filtered = filtered.Where(u =>
                (u.Name ?? string.Empty).ToLowerInvariant().Contains(term) ||
                (u.Email ?? string.Empty).ToLowerInvariant().Contains(term) ||
                (u.RollNumber ?? string.Empty).ToLowerInvariant().Contains(term));
        }

        var response = filtered.Select(u => new
        {
            u.Id,
            u.Name,
            u.Email,
            u.RollNumber,
            u.Semester,
            u.College,
            u.Course,
            u.Progress,
            u.QuizScore,
            u.CompletedCourses,
            role = string.IsNullOrWhiteSpace(u.Role) ? "Student" : u.Role,
            u.IsBlocked,
            u.CreatedAt
        });

        return Ok(new { students = response });
    }

    [HttpPut("students/{id}")]
    public async Task<IActionResult> UpdateStudent(string id, [FromBody] AdminStudentUpdateDto dto)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid student ID" });

        var target = await _context.Users.Find(u => u.Id == id).FirstOrDefaultAsync();
        if (target == null) return NotFound(new { message = "Student not found" });

        var normalizedRole = string.Equals(dto.Role?.Trim(), "Admin", StringComparison.OrdinalIgnoreCase)
            ? "Admin"
            : "Student";

        // Prevent admin from locking themselves out
        if (target.Id == admin.Id && (dto.IsBlocked || normalizedRole != "Admin"))
        {
            return BadRequest(new { message = "You cannot block or remove Admin role from your own account." });
        }

        var update = Builders<User>.Update
            .Set(u => u.Name, string.IsNullOrWhiteSpace(dto.Name) ? target.Name : dto.Name.Trim())
            .Set(u => u.RollNumber, (dto.RollNumber ?? string.Empty).Trim())
            .Set(u => u.Semester, (dto.Semester ?? string.Empty).Trim())
            .Set(u => u.Course, string.IsNullOrWhiteSpace(dto.Course) ? "BCA Student" : dto.Course.Trim())
            .Set(u => u.Role, normalizedRole)
            .Set(u => u.IsBlocked, dto.IsBlocked);

        await _context.Users.UpdateOneAsync(u => u.Id == id, update);

        return Ok(new { message = "Student updated successfully" });
    }

    [HttpDelete("students/{id}")]
    public async Task<IActionResult> DeleteStudent(string id)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid student ID" });

        if (id == admin.Id)
            return BadRequest(new { message = "You cannot delete your own admin account." });

        var result = await _context.Users.DeleteOneAsync(u => u.Id == id);
        if (result.DeletedCount == 0)
            return NotFound(new { message = "Student not found" });

        return Ok(new { message = "Student deleted successfully" });
    }

    // ---------- Notes Management ----------
    [HttpGet("notes")]
    public async Task<IActionResult> GetNotes()
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        var notes = await _context.Notes
            .Find(_ => true)
            .SortByDescending(n => n.UpdatedAt)
            .ToListAsync();

        return Ok(new { notes });
    }

    [HttpPost("notes")]
    public async Task<IActionResult> CreateNote([FromBody] NoteUpsertDto dto)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        var title = (dto.Title ?? string.Empty).Trim();
        var subject = (dto.Subject ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(subject))
            return BadRequest(new { message = "Title and subject are required." });

        if (dto.Semester < 1 || dto.Semester > 6)
            return BadRequest(new { message = "Semester must be between 1 and 6." });

        if (!IsSafeUrl(dto.FileUrl))
            return BadRequest(new { message = "Invalid file URL. Use http(s):// or a relative path." });

        var note = new NoteItem
        {
            Title = title,
            Semester = dto.Semester,
            Subject = subject,
            Unit = string.IsNullOrWhiteSpace(dto.Unit) ? "Unit 1" : dto.Unit.Trim(),
            Description = (dto.Description ?? string.Empty).Trim(),
            FileUrl = (dto.FileUrl ?? string.Empty).Trim(),
            IsPublished = dto.IsPublished,
            CreatedBy = admin.Email,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _context.Notes.InsertOneAsync(note);
        return Ok(new { message = "Note created successfully", note });
    }

    [HttpPut("notes/{id}")]
    public async Task<IActionResult> UpdateNote(string id, [FromBody] NoteUpsertDto dto)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid note ID" });

        var title = (dto.Title ?? string.Empty).Trim();
        var subject = (dto.Subject ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(subject))
            return BadRequest(new { message = "Title and subject are required." });

        if (dto.Semester < 1 || dto.Semester > 6)
            return BadRequest(new { message = "Semester must be between 1 and 6." });

        if (!IsSafeUrl(dto.FileUrl))
            return BadRequest(new { message = "Invalid file URL. Use http(s):// or a relative path." });

        var update = Builders<NoteItem>.Update
            .Set(n => n.Title, title)
            .Set(n => n.Semester, dto.Semester)
            .Set(n => n.Subject, subject)
            .Set(n => n.Unit, string.IsNullOrWhiteSpace(dto.Unit) ? "Unit 1" : dto.Unit.Trim())
            .Set(n => n.Description, (dto.Description ?? string.Empty).Trim())
            .Set(n => n.FileUrl, (dto.FileUrl ?? string.Empty).Trim())
            .Set(n => n.IsPublished, dto.IsPublished)
            .Set(n => n.UpdatedAt, DateTime.UtcNow);

        var result = await _context.Notes.UpdateOneAsync(n => n.Id == id, update);
        if (result.MatchedCount == 0)
            return NotFound(new { message = "Note not found" });

        return Ok(new { message = "Note updated successfully" });
    }

    [HttpDelete("notes/{id}")]
    public async Task<IActionResult> DeleteNote(string id)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid note ID" });

        var result = await _context.Notes.DeleteOneAsync(n => n.Id == id);
        if (result.DeletedCount == 0)
            return NotFound(new { message = "Note not found" });

        return Ok(new { message = "Note deleted successfully" });
    }

    // ---------- Quizzes Management ----------
    [HttpGet("quizzes")]
    public async Task<IActionResult> GetQuizzes()
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        var quizzes = await _context.Quizzes
            .Find(_ => true)
            .SortByDescending(q => q.UpdatedAt)
            .ToListAsync();

        return Ok(new { quizzes });
    }

    [HttpPost("quizzes")]
    public async Task<IActionResult> CreateQuiz([FromBody] QuizUpsertDto dto)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        var title = (dto.Title ?? string.Empty).Trim();
        var subject = (dto.Subject ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(subject))
            return BadRequest(new { message = "Title and subject are required." });

        if (dto.Semester < 1 || dto.Semester > 6)
            return BadRequest(new { message = "Semester must be between 1 and 6." });

        var questions = SanitizeQuestions(dto.Questions);
        if (questions.Count == 0)
            return BadRequest(new { message = "Add at least one valid question with 2+ options." });

        var quizDate = string.IsNullOrWhiteSpace(dto.QuizDate)
            ? DateTime.UtcNow.ToString("yyyy-MM-dd")
            : dto.QuizDate.Trim();

        if (dto.IsDaily)
        {
            await _context.Quizzes.UpdateManyAsync(
                q => q.IsDaily && q.QuizDate == quizDate,
                Builders<QuizItem>.Update.Set(q => q.IsDaily, false));
        }

        var quiz = new QuizItem
        {
            Title = title,
            Semester = dto.Semester,
            Subject = subject,
            Difficulty = string.IsNullOrWhiteSpace(dto.Difficulty) ? "Daily" : dto.Difficulty.Trim(),
            TimeSeconds = dto.TimeSeconds >= 60 && dto.TimeSeconds <= 7200 ? dto.TimeSeconds : 600,
            IsDaily = dto.IsDaily,
            QuizDate = quizDate,
            IsPublished = dto.IsPublished,
            Questions = questions,
            CreatedBy = admin.Email,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _context.Quizzes.InsertOneAsync(quiz);
        return Ok(new { message = "Quiz created successfully", quiz });
    }

    [HttpPut("quizzes/{id}")]
    public async Task<IActionResult> UpdateQuiz(string id, [FromBody] QuizUpsertDto dto)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid quiz ID" });

        var title = (dto.Title ?? string.Empty).Trim();
        var subject = (dto.Subject ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(subject))
            return BadRequest(new { message = "Title and subject are required." });

        if (dto.Semester < 1 || dto.Semester > 6)
            return BadRequest(new { message = "Semester must be between 1 and 6." });

        var questions = SanitizeQuestions(dto.Questions);
        if (questions.Count == 0)
            return BadRequest(new { message = "Add at least one valid question with 2+ options." });

        var quizDate = string.IsNullOrWhiteSpace(dto.QuizDate)
            ? DateTime.UtcNow.ToString("yyyy-MM-dd")
            : dto.QuizDate.Trim();

        if (dto.IsDaily)
        {
            await _context.Quizzes.UpdateManyAsync(
                q => q.IsDaily && q.QuizDate == quizDate && q.Id != id,
                Builders<QuizItem>.Update.Set(q => q.IsDaily, false));
        }

        var update = Builders<QuizItem>.Update
            .Set(q => q.Title, title)
            .Set(q => q.Semester, dto.Semester)
            .Set(q => q.Subject, subject)
            .Set(q => q.Difficulty, string.IsNullOrWhiteSpace(dto.Difficulty) ? "Daily" : dto.Difficulty.Trim())
            .Set(q => q.TimeSeconds, dto.TimeSeconds >= 60 && dto.TimeSeconds <= 7200 ? dto.TimeSeconds : 600)
            .Set(q => q.IsDaily, dto.IsDaily)
            .Set(q => q.QuizDate, quizDate)
            .Set(q => q.IsPublished, dto.IsPublished)
            .Set(q => q.Questions, questions)
            .Set(q => q.UpdatedAt, DateTime.UtcNow);

        var result = await _context.Quizzes.UpdateOneAsync(q => q.Id == id, update);
        if (result.MatchedCount == 0)
            return NotFound(new { message = "Quiz not found" });

        return Ok(new { message = "Quiz updated successfully" });
    }

    [HttpDelete("quizzes/{id}")]
    public async Task<IActionResult> DeleteQuiz(string id)
    {
        var admin = await VerifyActiveAdminAsync();
        if (admin == null) return Forbid();

        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Invalid quiz ID" });

        var result = await _context.Quizzes.DeleteOneAsync(q => q.Id == id);
        if (result.DeletedCount == 0)
            return NotFound(new { message = "Quiz not found" });

        return Ok(new { message = "Quiz deleted successfully" });
    }
}
